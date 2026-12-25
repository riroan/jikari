/**
 * 오늘의 한 판(/today): 복습 → 새 카드 → 짧은 글을 하루치로 묶은 계획. 순수 함수만.
 *
 * 계획은 그날 처음 열 때 한 번 만들어 기기에 두고, 어디까지 했는지는 따로 적지 않는다 —
 * 학습 기록(learningStates)과 읽은 글 기록에서 그때그때 세므로 중간에 나갔다 와도,
 * 같은 카드를 다른 화면에서 풀고 와도 맞아떨어진다.
 */
import { rarity } from "./word-frequency";
import type { ReviewItem } from "./review-entries";
import { isResting } from "./srs";
import { ratingBand } from "./rating";
import type { LearningState } from "./types";

export const TODAY_KEY = "jikari-today-v1";

export type TodayStep = "review" | "fresh" | "read";

/** 새 단어 하나와 거기 딸린 것: 그 단어를 빈칸으로 묻는 문장, 아직 안 본 한자 한 자. 값은 모두 카드 id. */
export interface FreshBundle {
  word: string;
  sentence?: string;
  kanji?: string;
}

export interface TodayPlan {
  /** toLocalDateKey */
  day: string;
  /** 만든 시각 — 이 뒤로 답한 복습 카드는 끝난 것 */
  at: number;
  /** key = learningStates 키 */
  review: (ReviewItem & { key: string })[];
  fresh: FreshBundle[];
  /** 오늘의 문형(문법 카드 id) 하나 — 되도록 오늘 읽을 글에 쓰인 것. 이 기능 전에 만든 계획에는 없다. */
  pattern?: string | null;
  /** 문형 카드를 읽었는지. 문법은 판정 없이 읽고 문제로 확인하므로 학습 기록만으로는 알 수 없다. */
  patternRead?: boolean;
  passage: string | null;
  /** 새 카드 수를 왜 이렇게 정했는지 한 줄 */
  note: string;
  skipped: TodayStep[];
}

type States = Readonly<Record<string, LearningState | undefined>>;

export const MAX_FRESH = 10;
/** 새 카드 한 장이 몇 주에 걸쳐 만드는 복습 부담을 이만큼으로 친다. */
const LOAD_PER_FRESH = 3;
const LOW_ACCURACY = 70;

/**
 * 오늘 넣을 새 카드 수. 하루 목표에서 복습량(오늘 기한분과 앞으로 6일 평균 중 큰 쪽)을 뺀
 * 여유의 1/3. 1년을 돌려 보면 이 규칙이 목표를 넘기는 날이 가장 적었다 (정답률 90%·목표 20장에
 * 약 20일, 6일 평균만 보는 규칙은 160일 이상). 정답률이 낮으면 절반.
 */
export function freshAllowance(o: {
  due: number;
  /** 내일부터 6일간 하루 평균 복습 수 */
  ahead: number;
  goal: number;
  /** 최근 7일 정답률(0–100), 기록이 적으면 null */
  accuracy: number | null;
}): { count: number; note: string } {
  const load = Math.max(o.due, o.ahead);
  const room = Math.min(MAX_FRESH, Math.max(0, Math.floor((o.goal - load) / LOAD_PER_FRESH)));
  const low = o.accuracy !== null && o.accuracy < LOW_ACCURACY;
  const count = low ? Math.floor(room / 2) : room;
  if (count === 0) {
    if (o.due >= o.goal) return { count, note: "복습이 하루 목표만큼 차서 오늘은 새 카드를 쉬어요" };
    if (o.ahead > o.due) return { count, note: "이번 주 복습이 많아 오늘은 새 카드를 쉬어요" };
    return { count, note: "복습에 집중하도록 오늘은 새 카드를 쉬어요" };
  }
  if (low) return { count, note: `최근 정답률이 ${o.accuracy}%라 새 카드는 ${count}장만 넣었어요` };
  if (room < 4) return { count, note: `복습이 많아 새 카드는 ${count}장만 넣었어요` };
  return { count, note: `복습에 여유가 있어 새 카드를 ${count}장 넣었어요` };
}

const seen = (s: LearningState | undefined) => !!s && s.lastReviewed > 0;

/**
 * 읽을 글: 안 읽은 글 중 실력에 가장 가까운 레벨에서, 처음 보는 단어가 가장 적은 것.
 * 글은 N5–N3뿐이라 그 위 실력은 N3로 친다.
 */
export function pickPassage(
  passages: readonly { id: string; level: number }[],
  read: Readonly<Record<string, unknown>>,
  rating: number,
  wordsOf: (id: string) => readonly { id: string }[],
  states: States,
): string | null {
  const target = Math.max(3, ratingBand(rating));
  const left = passages.filter((p) => read[p.id] === undefined);
  if (left.length === 0) return null;
  const gap = Math.min(...left.map((p) => Math.abs(p.level - target)));
  let best: { id: string; unseen: number } | null = null;
  for (const p of left) {
    if (Math.abs(p.level - target) !== gap) continue;
    const unseen = wordsOf(p.id).filter((w) => !seen(states[`vocab:${w.id}`])).length;
    if (!best || unseen < best.unseen) best = { id: p.id, unseen };
  }
  return best!.id;
}

export interface WordInfo {
  id: string;
  word: string;
  difficulty: number;
  /** 실제 쓰이는 빈도 (VocabCard.freq) */
  freq?: number;
}

/** 글에 나오는 단어라도 실력보다 이만큼 넘게 어려우면 먼저 넣지 않는다 (JLPT 한 단계). */
const REACH = 250;

/**
 * 아직 안 본 단어를 넣을 순서로: 오늘 읽을 글에 나오는 단어 먼저(배우고 바로 글에서 만난다),
 * 그다음 실력에 가깝고 자주 쓰이는 순. `words`는 미리 섞어서 준다 — 같은 거리면 준 순서를 지킨다.
 */
export function freshWords<T extends WordInfo>(
  words: readonly T[],
  states: States,
  rating: number,
  inPassage: ReadonlySet<string>,
): T[] {
  const rank = (w: T) =>
    rarity(w.freq) + (inPassage.has(w.id) && w.difficulty <= rating + REACH ? -1000 : Math.abs(w.difficulty - rating));
  return words
    .filter((w) => !seen(states[`vocab:${w.id}`]))
    .map((w) => ({ w, r: rank(w) }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.w);
}

/** 새 카드가 이보다 적은 날은 문형을 넣지 않는다 — 단어와 문장이 먼저다. */
const PATTERN_MIN = 3;

/**
 * 오늘의 문형: 읽을 글에 쓰인 것 중 아직 안 배운 가장 쉬운 것(너무 어려우면 빼고),
 * 없으면 실력에 가장 가까운 것. `patterns`는 미리 섞어서 준다.
 */
export function pickPattern(
  patterns: readonly { id: string; difficulty: number }[],
  states: States,
  rating: number,
  inPassage: ReadonlySet<string>,
  count: number,
): string | null {
  if (count < PATTERN_MIN) return null;
  const left = patterns.filter((p) => !seen(states[patternKey(p.id)]));
  const rank = (p: { id: string; difficulty: number }) =>
    inPassage.has(p.id) && p.difficulty <= rating + REACH
      ? p.difficulty - 10_000
      : Math.abs(p.difficulty - rating);
  let best: { id: string; r: number } | null = null;
  for (const p of left) {
    const r = rank(p);
    if (!best || r < best.r) best = { id: p.id, r };
  }
  return best?.id ?? null;
}

export const patternKey = (id: string) => `grammar:pattern:${id}`;

export interface BundleSource {
  /** 이 단어를 빈칸으로 묻는 문장 카드 id들 */
  sentencesOf: (word: string) => readonly string[];
  /** 한자 카드 id (없으면 undefined) */
  kanjiOf: (char: string) => string | undefined;
}

/** 단어 하나의 묶음. `room`장까지만 — 단어, 문장, 한자 순으로 채운다. */
export function bundleFor(
  w: { id: string; word: string },
  states: States,
  src: BundleSource,
  room = 3,
  used: ReadonlySet<string> = new Set(),
): FreshBundle {
  const out: FreshBundle = { word: w.id };
  if (room >= 2) {
    const s = src.sentencesOf(w.word).find((id) => !seen(states[`sentence:${id}`]));
    if (s) out.sentence = s;
  }
  if (room >= (out.sentence ? 3 : 2)) {
    const k = [...w.word]
      .map(src.kanjiOf)
      .find((id) => id !== undefined && !used.has(id) && !seen(states[`kanji:${id}`]));
    if (k) out.kanji = k;
  }
  return out;
}

const sizeOf = (b: FreshBundle) => 1 + (b.sentence ? 1 : 0) + (b.kanji ? 1 : 0);

/** 후보 단어를 앞에서부터 묶어 정확히 `count`장까지. */
export function fillBundles(
  words: readonly { id: string; word: string }[],
  count: number,
  states: States,
  src: BundleSource,
): FreshBundle[] {
  const out: FreshBundle[] = [];
  const used = new Set<string>();
  let left = count;
  for (const w of words) {
    if (left <= 0) break;
    const b = bundleFor(w, states, src, left, used);
    if (b.kanji) used.add(b.kanji);
    out.push(b);
    left -= sizeOf(b);
  }
  return out;
}

export interface TodayLeft {
  review: TodayPlan["review"];
  /** 처음 보는 카드로 넘길 것 (단어·한자, 끝에 문형), 순서대로 */
  study: { mode: "vocab" | "kanji" | "grammar"; id: string }[];
  /** 방금 배운 단어를 문장에서 떠올릴 문장 카드 */
  recall: string[];
  /** 방금 읽은 문형을 물을 문법 카드 */
  pattern: string | null;
  passage: string | null;
}

/** 계획에서 아직 안 한 것. 건너뛴 단계는 비어 있다. */
export function todayLeft(
  plan: TodayPlan,
  states: States,
  read: Readonly<Record<string, unknown>>,
  now: number,
): TodayLeft {
  const skip = (s: TodayStep) => plan.skipped.includes(s);
  const fresh = skip("fresh") ? [] : plan.fresh;
  const pattern = plan.pattern && !skip("fresh") && !seen(states[patternKey(plan.pattern)]) ? plan.pattern : null;
  return {
    review: skip("review") ? [] : plan.review.filter((r) => (states[r.key]?.lastReviewed ?? 0) < plan.at),
    study: [
      ...fresh.flatMap((b) => [
        ...(seen(states[`vocab:${b.word}`]) ? [] : [{ mode: "vocab" as const, id: b.word }]),
        ...(!b.kanji || seen(states[`kanji:${b.kanji}`]) ? [] : [{ mode: "kanji" as const, id: b.kanji }]),
      ]),
      ...(pattern && !plan.patternRead ? [{ mode: "grammar" as const, id: pattern }] : []),
    ],
    // 「이미 잘 알아요」로 치운 단어는 문장으로 다시 묻지 않는다
    recall: fresh.flatMap((b) =>
      b.sentence && !seen(states[`sentence:${b.sentence}`]) && !isResting(states[`vocab:${b.word}`], now)
        ? [b.sentence]
        : [],
    ),
    pattern,
    passage: skip("read") || !plan.passage || read[plan.passage] !== undefined ? null : plan.passage,
  };
}

export const leftCounts = (l: TodayLeft) => ({
  review: l.review.length,
  // 문형은 읽기와 문제를 합쳐 한 장으로 센다
  fresh: l.study.filter((i) => i.mode !== "grammar").length + l.recall.length + (l.pattern ? 1 : 0),
  read: l.passage ? 1 : 0,
});

/** 저장된 계획. 날이 바뀌었거나 깨졌으면 null (새로 만든다). */
export function parsePlan(raw: string | null, day: string): TodayPlan | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as TodayPlan;
    const ok =
      !!p && p.day === day && typeof p.at === "number" && Array.isArray(p.review) && Array.isArray(p.fresh) &&
      Array.isArray(p.skipped) && (p.passage === null || typeof p.passage === "string");
    return ok ? p : null;
  } catch {
    return null;
  }
}
