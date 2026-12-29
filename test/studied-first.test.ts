import { beforeEach, describe, expect, it } from "vitest";
import { loadReviewLog, type ReviewLogEntry } from "@/lib/review-log";
import { useStore } from "@/lib/store";
import { grammarOfCard, studiedFirst, wordOfForm } from "@/lib/studied-first";
import type { CardMode, LearningState } from "@/lib/types";

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 29, 12).getTime();
const st = (mode: CardMode, cardId: string, over: Partial<LearningState> = {}): LearningState => ({
  cardKey: `${mode}:${cardId}`, mode, cardId, box: 2, nextDue: NOW + DAY, correctStreak: 1, lastReviewed: NOW - DAY, ...over,
});
const states = (...xs: LearningState[]) => Object.fromEntries(xs.map((s) => [s.cardKey, s]));
const log = (k: string, t: number, s?: 1): ReviewLogEntry => ({ k, t, ok: true, m: "c", b: 1, ...(s ? { s } : {}) });
const base = { mode: "vocab" as const, seed: 1, now: NOW };

describe("studiedFirst", () => {
  it("공부만 한 카드(최근 날부터) → 전에 배운 카드 → 처음 보는 카드", () => {
    const deck = ["new1", "old", "yesterday", "new2", "today"];
    const out = studiedFirst({
      ...base, deck, ids: deck,
      states: states(st("vocab", "old"), st("vocab", "yesterday"), st("vocab", "today")),
      log: [log("vocab:old", NOW - 3 * DAY, 1), log("vocab:old", NOW - 2 * DAY), log("vocab:yesterday", NOW - DAY, 1), log("vocab:today", NOW - 1000, 1)],
    });
    expect(out).toEqual(["today", "yesterday", "old", "new1", "new2"]);
  });

  it("뽑을 때 빠진 배운 카드도 새 카드보다 먼저, 고른 범위 밖 카드는 넣지 않는다", () => {
    const out = studiedFirst({
      ...base, deck: ["n"], ids: ["n", "a", "b"], states: states(st("vocab", "a"), st("vocab", "b"), st("vocab", "다른레벨")),
      log: [log("vocab:b", NOW - 5, 1)],
    });
    expect(out).toEqual(["b", "a", "n"]);
  });

  it("쉬는 카드·다른 과목·되돌린 공부는 당기지 않고, 배운 게 없으면 그대로다", () => {
    const deck = ["n", "rest", "k", "undone"];
    const out = studiedFirst({
      ...base, deck, ids: deck,
      states: states(st("vocab", "rest", { box: 5 }), st("kanji", "k"), st("vocab", "undone", { lastReviewed: 0 })),
      log: [log("vocab:undone", NOW - 5, 1)],
    });
    expect(out).toEqual(deck);
  });

  it("활용은 어느 형이든, 문법은 접두사를 떼고 덱의 카드와 맞춘다", () => {
    const deck = ["x", "v1"];
    expect(studiedFirst({ ...base, mode: "conjugation", idOf: wordOfForm, deck, ids: deck, states: states(st("conjugation", "v1:te")), log: [] })).toEqual(["v1", "x"]);
    expect(studiedFirst({ ...base, mode: "grammar", idOf: grammarOfCard, deck, ids: deck, states: states(st("grammar", "pattern:v1")), log: [] })).toEqual(["v1", "x"]);
  });
});

describe("답변 기록의 공부 표시", () => {
  beforeEach(() => localStorage.clear());
  it("공부 카드 판정에만 붙는다", () => {
    const { review } = useStore.getState();
    review("vocab", "a", true, "choice", undefined, undefined, false);
    review("vocab", "b", true);
    expect(loadReviewLog().map((e) => e.s)).toEqual([1, undefined]);
  });
});
