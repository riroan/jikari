/**
 * Infinite random deck iteration.
 *
 * Shuffles ids, tracks position, auto-reshuffles when exhausted.
 * Deterministic given a seed — useful for tests and consistency across renders.
 */

import { seededRandom, seededShuffle } from "./prng";

export function shuffleIds<T>(ids: readonly T[], seed: number): T[] {
  return seededShuffle(ids, seed);
}

/**
 * Inclusion probability per Leitner box — 1 / INTERVAL_DAYS.
 * Matches the SRS cadence so a box-5 card appears in roughly 1/14 of epochs,
 * while box-1 cards always appear. Keeps the quiz deck aligned with how
 * "due" the user is for that card.
 */
const BOX_INTERVAL: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 7,
  5: 14,
};

function hashSeedId(seed: number, id: string): number {
  let h = seed | 0;
  for (let i = 0; i < id.length; i++) {
    h = Math.imul(h ^ id.charCodeAt(i), 2654435761) | 0;
  }
  return h >>> 0;
}

/**
 * Adaptive-difficulty weighting for {@link weightedShuffleIds}. Omit it and the
 * deck is box-weighted only — exactly the pre-rating behaviour.
 */
export interface DifficultyWeighting {
  /** Item difficulty on the rating scale (see lib/rating.ts). */
  difficultyOf: (id: string) => number;
  /** The user's current rating for this mode. */
  rating: number;
  /** 카드마다 뽑힐 확률에 곱하는 몫 (0–1). 처음 보는 드문 단어를 덜 내는 데 쓴다. */
  shareOf?: (id: string) => number;
}

/**
 * Aim slightly *above* the user so the deck stays "just hard enough" instead of
 * comfortable. 50 ≈ a fifth of the gap between two JLPT bands.
 */
const TARGET_OFFSET = 50;

/**
 * Half-weight distance from the target, in rating points. At 250 (= one JLPT
 * band) the neighbouring level still shows up often and the level after that
 * occasionally, so progress feels gradual rather than gated.
 *
 * ponytail: Cauchy-shaped rather than Gaussian — no exp(), same shape where it
 * matters, fatter tails so nothing is ever fully locked out. TARGET_OFFSET and
 * BAND_WIDTH are the tuning knobs; neither is fitted to real answer data yet.
 */
const BAND_WIDTH = 250;

function difficultyWeight(difficulty: number, rating: number): number {
  const z = (difficulty - rating - TARGET_OFFSET) / BAND_WIDTH;
  return 1 / (1 + z * z);
}

/** 실력보다 쉬운 1단계 카드의 난이도 가중치 하한 — 두 판에 한 번은 나온다. */
export const BOX1_FLOOR = 0.5;

/** hashSeedId is a uint32; divide to get a deterministic [0, 1) draw. */
const UINT32 = 0x1_0000_0000;

/**
 * 카드별 확률만 곱하면 레벨별 카드 *수*가 그대로 섞인다: 한자 N5는 113자인데
 * N4~N1은 수백~천 자라, 초보에게 가중치 0.1짜리 N1이 0.96짜리 N5만큼 나왔다.
 * 그래서 목표 레벨(가중치가 가장 큰 띠)보다 *어려운* 띠는 목표 띠의 카드 수에
 * 맞춰 줄인다 — 띠끼리의 비율이 카드 수가 아니라 가중치를 따른다.
 * 쉬운 띠는 줄이지 않는다 (복습·1단계 하한을 굶기지 않게).
 */
function harderBandShrink(ids: readonly string[], weighting: DifficultyWeighting): Map<number, number> {
  const counts = new Map<number, number>();
  for (const id of ids) {
    const d = weighting.difficultyOf(id);
    counts.set(d, (counts.get(d) ?? 0) + 1);
  }
  let peak = 0;
  let peakW = -1;
  for (const d of counts.keys()) {
    const w = difficultyWeight(d, weighting.rating);
    if (w > peakW) [peak, peakW] = [d, w];
  }
  const peakCount = counts.get(peak) ?? 0;
  const shrink = new Map<number, number>();
  for (const [d, n] of counts) shrink.set(d, d > peak ? Math.min(1, peakCount / n) : 1);
  return shrink;
}

/**
 * Box-weighted deck, optionally narrowed to the user's difficulty band.
 *
 * Each id is included with probability `1/INTERVAL_DAYS[box] * difficultyWeight`,
 * then the surviving set is shuffled with the given seed. The two factors answer
 * different questions and multiply cleanly: the box says *when* a card is due,
 * the difficulty weight says whether it is worth asking *now*.
 *
 * Deterministic per (seed, box-snapshot, rating) — callers should pass
 * `seed + epoch * k` so each epoch gets a fresh sample without invalidating
 * mid-epoch.
 *
 * Fallback: if no ids survive (everything at high box + adversarial hash),
 * the full deck is shuffled instead — we never want an empty quiz.
 */
export function weightedShuffleIds(
  ids: readonly string[],
  getBox: (id: string) => 1 | 2 | 3 | 4 | 5,
  seed: number,
  weighting?: DifficultyWeighting,
): string[] {
  const shrink = weighting ? harderBandShrink(ids, weighting) : undefined;
  const kept: string[] = [];
  for (const id of ids) {
    const box = getBox(id);
    const d = weighting ? weighting.difficultyOf(id) : 0;
    const w = weighting ? difficultyWeight(d, weighting.rating) * (shrink!.get(d) ?? 1) : 1;
    // 실력보다 쉬운 1단계 카드(처음 보는 카드·틀려서 돌아온 카드)는 실력이 올라도
    // 덜 나오면 안 된다: N3 수준이 되면 남은 N5 미학습 단어가 판마다 17%로만 나와
    // 다 보기까지 오래 걸렸다. 어려운 쪽에는 걸지 않는다 (초보에게 N1 새 카드가 쏟아지면 안 됨).
    const floored = weighting && box === 1 && d <= weighting.rating ? Math.max(w, BOX1_FLOOR) : w;
    const p = (1 / BOX_INTERVAL[box]) * floored * (weighting?.shareOf?.(id) ?? 1);
    if (hashSeedId(seed, id) / UINT32 < p) kept.push(id);
  }
  if (kept.length === 0) return shuffleIds(ids, seed);
  return shuffleIds(kept, seed);
}

/**
 * 난이도가 카드가 아니라 카드 *밖*에 있는 축에서 하나를 고른다 — 활용형이
 * 그렇다 (lib/rating.ts의 conjugationFormDifficulty 참조).
 *
 * 덱과 같은 Cauchy 가중치를 쓰므로 하드 게이트가 아니다: θ가 낮아도 使役이
 * 가끔은 나오고, θ가 높아도 ます형이 사라지지는 않는다.
 */
export function pickByDifficulty<T>(
  items: readonly T[],
  difficultyOf: (item: T) => number,
  rating: number,
  seed: number,
): T {
  const weights = items.map((item) => difficultyWeight(difficultyOf(item), rating));
  const total = weights.reduce((sum, w) => sum + w, 0);
  // shuffleIds와 같은 PRNG. 시드 하나에서 [0, 1) 하나를 뽑는다.
  let draw = seededRandom(seed)() * total;
  for (let i = 0; i < items.length; i++) {
    draw -= weights[i];
    if (draw < 0) return items[i];
  }
  return items[items.length - 1];
}
