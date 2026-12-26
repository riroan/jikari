import type { CardMode, LearningState } from "./types";

/**
 * Leitner box 5-stage SRS
 *
 * Box → days until next review:
 *   1 → 1, 2 → 2, 3 → 4, 4 → 7, 5 → 14
 *
 * Rules:
 *   - Correct: box +1 (cap 5), nextDue = now + intervalDays(newBox)
 *   - Correct at box 5: interval = 2 × time actually survived since the last
 *     review, clamped to [14, 180] days (see {@link graduatedIntervalMs})
 *   - Wrong (answerMode='choice'): box → 1, nextDue = now + 1 day
 *   - Wrong (answerMode='typed'):  box → max(1, box-1), nextDue = now + 1 day
 *     (typed은 오타·送り仮名·표기 변이로 box 5→1 리셋이 과함. -1 스텝이 공정.)
 *   correctStreak → 0 on any wrong.
 *   - Slow correct (see {@link markAnswered}): box held, nextDue = now + the
 *     current box's interval (box 5: the already-scheduled gap if longer).
 *     Never demotes; wrong answers are unaffected.
 *   - Correct too early (less than half of the scheduled gap has passed, see {@link tooEarly}):
 *     box and nextDue stay. Answering the same card again the same day proves little.
 *   - nextDue is always {@link DAY_START_HOUR}:00 local time of its day, so a card studied at 21:00
 *     is ready the next morning, not at 21:00.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

const INTERVAL_DAYS: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 7,
  5: 14,
};

/** spoken: 음성 인식이 맞다고 확인한 말하기 답 — 스케줄은 typed와 같고, 경험치만 더 준다. */
export type AnswerMode = "choice" | "typed" | "spoken";

/** 0 = typing off (always 4-choice). */
export type ThresholdBox = 0 | 2 | 3 | 4 | 5;

/**
 * Pick quiz input mode based on Leitner box.
 * Box < threshold → 'choice' (recognition — 4지선다).
 * Box ≥ threshold → 'typed'  (active recall — 자유 타이핑).
 *
 * Box 1 cards always stay in 'choice' even if threshold=2 — 신규 카드는 인지부터.
 * threshold 2는 box 1 제외하고 box 2부터 typed.
 */
export function pickMode(
  box: LearningState["box"],
  threshold: ThresholdBox,
): Exclude<AnswerMode, "spoken"> {
  return threshold !== 0 && box >= threshold ? "typed" : "choice";
}

export function cardKey(mode: CardMode, cardId: string): string {
  return `${mode}:${cardId}`;
}

export function parseCardKey(key: string): { mode: CardMode; cardId: string } {
  const idx = key.indexOf(":");
  return {
    mode: key.slice(0, idx) as CardMode,
    cardId: key.slice(idx + 1),
  };
}

export function newLearningState(
  mode: CardMode,
  cardId: string,
  now: number
): LearningState {
  return {
    cardKey: cardKey(mode, cardId),
    mode,
    cardId,
    box: 1,
    nextDue: now,
    correctStreak: 0,
    lastReviewed: 0,
  };
}

/** Longest gap between reviews of a box-5 card. */
export const MAX_INTERVAL_DAYS = 180;

/**
 * A fixed 14-day cap brings every mastered card back twice a month forever,
 * so review load grows with the deck instead of with what is still shaky.
 * Box 5 instead doubles the gap the card just survived — derived from
 * lastReviewed alone, so no extra column is stored.
 *
 * Elapsed time, not the scheduled interval: the quiz deck can serve a card
 * before it is due. (A much-too-early answer never gets here — see tooEarly.)
 */
function graduatedIntervalMs(state: LearningState, now: number): number {
  const floor = INTERVAL_DAYS[5] * DAY_MS;
  if (state.box < 5 || state.lastReviewed === 0) return floor;
  const survived = now - state.lastReviewed;
  return Math.min(MAX_INTERVAL_DAYS * DAY_MS, Math.max(floor, 2 * survived));
}

/** A correct answer slower than this holds the box instead of promoting. */
export const SLOW_CHOICE_MS = 8_000;
export const SLOW_TYPED_MS = 15_000;
/** Longer gaps are "unknown" (phone lock, walked away): promote normally. */
export const MAX_THINK_MS = 60_000;

let shownAt = 0;
let hiddenSinceShown = false;
let slowPending = false;
let visibilityBound = false;

/** Call when a question appears (mount and after each advance). */
export function markShown(): void {
  if (typeof document === "undefined") return;
  if (!visibilityBound) {
    visibilityBound = true;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) hiddenSinceShown = true;
    });
  }
  shownAt = Date.now();
  hiddenSinceShown = document.hidden;
  slowPending = false;
}

/**
 * Call at the moment the answer is given (not when 다음 is pressed — review()
 * runs later). Returns whether it was slow; review() consumes the same flag.
 */
export function markAnswered(mode: AnswerMode): boolean {
  const ms = Date.now() - shownAt;
  const limit = mode === "choice" ? SLOW_CHOICE_MS : SLOW_TYPED_MS;
  slowPending =
    shownAt > 0 &&
    !hiddenSinceShown &&
    !(typeof document !== "undefined" && document.hidden) &&
    ms > limit &&
    ms <= MAX_THINK_MS;
  return slowPending;
}

/** Read-and-clear, so a flag never leaks onto a later review. */
export function takeSlow(): boolean {
  const v = slowPending;
  slowPending = false;
  return v;
}

/** 복습 날이 시작되는 시각. 밤 12시를 넘겨 공부해도 방금 본 카드가 바로 돌아오지 않게 새벽으로 둔다. */
export const DAY_START_HOUR = 4;

/** now에서 ms 뒤인 날의 새벽 4시 — 복습은 시각이 아니라 날짜로 돌아온다. */
function dueAt(now: number, ms: number): number {
  const d = new Date(now + ms);
  d.setHours(DAY_START_HOUR, 0, 0, 0);
  return d.getTime();
}

/** 잡힌 간격의 절반도 지나기 전인가 — 이때 맞힌 것은 오래 기억한다는 증거가 못 된다. */
function tooEarly(state: LearningState, now: number): boolean {
  return state.lastReviewed > 0 && now < state.nextDue && now - state.lastReviewed < (state.nextDue - state.lastReviewed) / 2;
}

export function advance(
  state: LearningState,
  correct: boolean,
  now: number,
  answerMode: AnswerMode = "choice",
  slow = false,
): LearningState {
  if (correct && tooEarly(state, now)) {
    return { ...state, correctStreak: state.correctStreak + 1, lastReviewed: now };
  }
  if (correct && slow) {
    // Box 5 may already be graduated beyond 14 days: hold that interval, don't shorten it.
    const prev = state.box === 5 && state.lastReviewed > 0 ? state.nextDue - state.lastReviewed : 0;
    return {
      ...state,
      nextDue: dueAt(now, Math.max(INTERVAL_DAYS[state.box] * DAY_MS, prev)),
      correctStreak: state.correctStreak + 1,
      lastReviewed: now,
    };
  }
  if (correct) {
    const newBox = Math.min(5, state.box + 1) as 1 | 2 | 3 | 4 | 5;
    return {
      ...state,
      box: newBox,
      nextDue: dueAt(now, newBox === 5 ? graduatedIntervalMs(state, now) : INTERVAL_DAYS[newBox] * DAY_MS),
      correctStreak: state.correctStreak + 1,
      lastReviewed: now,
    };
  }
  const demotedBox =
    answerMode === "choice"
      ? 1
      : (Math.max(1, state.box - 1) as 1 | 2 | 3 | 4 | 5);
  return {
    ...state,
    box: demotedBox,
    nextDue: dueAt(now, DAY_MS),
    correctStreak: 0,
    lastReviewed: now,
  };
}

export interface TodayQueue {
  due: LearningState[];
  new: LearningState[];
}

/**
 * Get today's learning queue.
 *
 * - `due`: cards where nextDue <= now (sorted oldest-due first)
 * - `new`: never-reviewed cards (lastReviewed === 0)
 */
export function getTodayQueue(
  states: LearningState[],
  now: number
): TodayQueue {
  const due: LearningState[] = [];
  const newCards: LearningState[] = [];

  for (const s of states) {
    if (s.lastReviewed === 0) {
      newCards.push(s);
    } else if (s.nextDue <= now) {
      due.push(s);
    }
  }

  due.sort((a, b) => a.nextDue - b.nextDue);

  return { due, new: newCards };
}

/**
 * Count of cards that have been mastered (box 4 or 5).
 * Used by progress map to color cells.
 */
export function masteryLevel(state: LearningState | undefined): "new" | "learning" | "mastered" {
  if (!state || state.lastReviewed === 0) return "new";
  if (state.box >= 4) return "mastered";
  return "learning";
}

export const INTERVALS = INTERVAL_DAYS;

/**
 * "알고있음"을 누르면 다음 복습까지 며칠인지 (공부 카드 버튼 라벨용).
 * 아직 본 적 없는 카드는 box 1에서 시작한다고 보고 계산한다. 날짜 차이, 최소 1일.
 */
export function previewKnownDays(
  state: LearningState | undefined,
  mode: CardMode,
  cardId: string,
  now: number,
): number {
  const base = state ?? newLearningState(mode, cardId, now);
  const next = advance(base, true, now);
  return Math.max(1, Math.round((new Date(next.nextDue).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / DAY_MS));
}

/** 「이미 알아요」로 치운 카드가 다시 나오기까지 — box 5의 최장 간격과 같다. */
export const KNOWN_INTERVAL_DAYS = MAX_INTERVAL_DAYS;

/**
 * 「이미 잘 알아요 · 다시 안 보기」 — 처음 보는 카드라도 곧바로 box 5에 올리고
 * 최장 간격(180일) 뒤로 미룬다. Anki의 suspend와 달리 영영 숨기지는 않는다: 그때 복습에서
 * 한 번 확인하고, 맞히면 graduatedIntervalMs가 180일을 그대로 이어 간다.
 * lastReviewed = now — 새 카드 목록에서 빠지고, 기기 간 병합에서도 이 결정이 이긴다.
 */
export function markKnown(state: LearningState, now: number): LearningState {
  return {
    ...state,
    box: 5,
    nextDue: now + KNOWN_INTERVAL_DAYS * DAY_MS,
    correctStreak: state.correctStreak + 1,
    lastReviewed: now,
  };
}

/** 「다시 보기」로 돌린 카드의 단계 — 4일 간격 단계(가운데)에서 다시 쌓는다. */
export const REVIEW_AGAIN_BOX = 3;

/**
 * 「다시 보기」 — 쉬는 카드(markKnown 등)를 보통 복습으로 되돌린다. 오늘 바로 복습 차례가 되고,
 * 단계는 3으로 내린다: 「이미 알아요」는 답 없이 5단계로 올린 것이라, 그대로 5단계면 한 번 맞히자마자
 * 다시 14일 넘게 쉰다. 1단계까지는 내리지 않는다 (틀린 게 아니므로).
 * lastReviewed는 그대로 — 새 카드 목록으로 돌아가지 않고 복습 덱에 들어간다.
 */
export function reviewAgain(state: LearningState, now: number): LearningState {
  return {
    ...state,
    box: Math.min(state.box, REVIEW_AGAIN_BOX) as LearningState["box"],
    nextDue: now,
  };
}

/** 익힌(box 5) 카드가 아직 복습 날이 오지 않아 쉬는 중인지. 공부 덱에서 뺀다. */
export function isResting(state: LearningState | undefined, now: number): boolean {
  return !!state && state.box === 5 && state.lastReviewed > 0 && state.nextDue > now;
}

/** 이 과목에서 쉬는 중인 카드 id. */
export function restingIds(
  states: Record<string, LearningState>,
  mode: CardMode,
  now: number = Date.now(),
): Set<string> {
  const out = new Set<string>();
  for (const s of Object.values(states)) {
    if (s.mode === mode && isResting(s, now)) out.add(s.cardId);
  }
  return out;
}

/**
 * 공부 덱에서 쉬는 카드를 뺀다. 전부 쉬는 중이면 빈 덱 대신 원래 목록을 돌려준다
 * (다 익힌 사람도 넘겨 보기는 할 수 있게).
 */
export function withoutRestingBy<T>(
  ids: readonly T[],
  stateOf: (id: T) => LearningState | undefined,
  now: number = Date.now(),
): readonly T[] {
  const kept = ids.filter((id) => !isResting(stateOf(id), now));
  return kept.length > 0 ? kept : ids;
}

export function withoutResting<T extends string>(ids: readonly T[], resting: ReadonlySet<string>): readonly T[] {
  if (resting.size === 0) return ids;
  const kept = ids.filter((id) => !resting.has(id));
  return kept.length > 0 ? kept : ids;
}
