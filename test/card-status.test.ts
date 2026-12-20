import { describe, it, expect, beforeEach } from "vitest";
import { cardStatusParts, formatDue, missCounts } from "@/lib/card-status";
import { REVIEW_AGAIN_BOX, isResting, markKnown, newLearningState, reviewAgain } from "@/lib/srs";
import { useStore } from "@/lib/store";
import { loadReviewLog } from "@/lib/review-log";
import { toLocalDateKey } from "@/lib/heatmap";
import type { LearningState } from "@/lib/types";

const DAY = 24 * 60 * 60 * 1000;
// 로컬 시각으로 만든다 — 날짜 경계 계산이 시간대와 상관없이 맞게.
const NOW = new Date(2026, 5, 10, 21, 0).getTime();
const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).getTime();

const seen = (box: LearningState["box"], nextDue: number): LearningState => ({
  ...newLearningState("vocab", "v1", NOW),
  box,
  nextDue,
  lastReviewed: NOW - DAY,
});

describe("formatDue", () => {
  it("uses local calendar days, overdue reads as today", () => {
    expect(formatDue(NOW - 3 * DAY, NOW)).toBe("오늘");
    expect(formatDue(at(2026, 6, 10, 23), NOW)).toBe("오늘");
    // 3시간 뒤라도 자정을 넘으면 내일
    expect(formatDue(at(2026, 6, 11, 0), NOW)).toBe("내일");
    expect(formatDue(at(2026, 6, 14), NOW)).toBe("4일 뒤");
    expect(formatDue(at(2026, 7, 10), NOW)).toBe("30일 뒤");
  });

  it("falls back to a date beyond 30 days, with the year only when it differs", () => {
    expect(formatDue(at(2026, 7, 11), NOW)).toBe("7월 11일");
    expect(formatDue(at(2027, 1, 5), NOW)).toBe("2027년 1월 5일");
  });
});

describe("cardStatusParts", () => {
  it("marks unseen cards as new", () => {
    expect(cardStatusParts(undefined, NOW)).toEqual(["새 카드"]);
    expect(cardStatusParts(newLearningState("vocab", "v1", NOW), NOW)).toEqual(["새 카드"]);
  });

  it("shows box and next review", () => {
    expect(cardStatusParts(seen(3, at(2026, 6, 11)), NOW)).toEqual(["3단계", "다음 복습 내일"]);
  });

  it("flags resting cards and appends misses only when ≥1", () => {
    const known = markKnown(newLearningState("vocab", "v1", NOW), NOW);
    expect(cardStatusParts(known, NOW, 0)).toEqual(["5단계", "쉬는 중", "다음 복습 12월 7일"]);
    expect(cardStatusParts(seen(2, NOW), NOW, 2)).toEqual(["2단계", "다음 복습 오늘", "틀림 2"]);
    expect(cardStatusParts(undefined, NOW, 1)).toEqual(["새 카드", "틀림 1"]);
  });
});

describe("missCounts", () => {
  it("counts wrong answers per card in one pass", () => {
    const m = missCounts([
      { k: "vocab:a", t: 1, ok: false, m: "c", b: 1 },
      { k: "vocab:a", t: 2, ok: true, m: "c", b: 1 },
      { k: "vocab:a", t: 3, ok: false, m: "t", b: 2 },
      { k: "kanji:b", t: 4, ok: true, m: "c", b: 1 },
    ]);
    expect(m.get("vocab:a")).toBe(2);
    expect(m.has("kanji:b")).toBe(false);
  });
});

describe("srs.reviewAgain", () => {
  it("brings a resting card back: due now, box 3, still not new", () => {
    const known = markKnown(newLearningState("kanji", "語", NOW - DAY), NOW - DAY);
    expect(isResting(known, NOW)).toBe(true);
    const back = reviewAgain(known, NOW);
    expect(back.box).toBe(REVIEW_AGAIN_BOX);
    expect(back.nextDue).toBe(NOW);
    expect(back.lastReviewed).toBe(known.lastReviewed);
    expect(isResting(back, NOW)).toBe(false);
  });

  it("never raises a lower box", () => {
    expect(reviewAgain(seen(2, NOW + 5 * DAY), NOW).box).toBe(2);
  });
});

describe("store.reviewAgain", () => {
  beforeEach(() => {
    useStore.getState().reset();
    localStorage.clear();
  });

  it("undoes 「이미 알아요」 into today's reviews without counting as an answer", () => {
    useStore.getState().markKnown("vocab", "v1");
    const heat = useStore.getState().heatmap[toLocalDateKey(Date.now())];
    useStore.getState().reviewAgain("vocab", "v1");
    const s = useStore.getState();
    const st = s.learningStates["vocab:v1"];
    expect(st.box).toBe(REVIEW_AGAIN_BOX);
    expect(st.nextDue).toBeLessThanOrEqual(Date.now());
    expect(s.heatmap[toLocalDateKey(Date.now())]).toBe(heat);
    expect(s.quizStats).toEqual({});
    expect(loadReviewLog()).toHaveLength(0);
  });

  it("does nothing for a card with no state", () => {
    useStore.getState().reviewAgain("vocab", "nope");
    expect(useStore.getState().learningStates).toEqual({});
  });
});
