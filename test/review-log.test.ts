import { beforeEach, describe, expect, it } from "vitest";
import { REVIEW_LOG_CAP, REVIEW_LOG_KEY, appendReviewLog, loadReviewLog, normalizeReviewLog } from "@/lib/review-log";
import { useStore } from "@/lib/store";

beforeEach(() => window.localStorage.removeItem(REVIEW_LOG_KEY));

describe("review log", () => {
  it("review()마다 한 줄: 카드·정오·입력 방식·답하기 전 단계", () => {
    useStore.getState().reset();
    useStore.getState().review("vocab", "v1", true, "choice");
    useStore.getState().review("vocab", "v1", false, "typed");
    const log = loadReviewLog();
    expect(log.map((e) => [e.k, e.ok, e.m, e.b])).toEqual([
      ["vocab:v1", true, "c", 1],
      ["vocab:v1", false, "t", 2],
    ]);
  });

  it("최근 CAP개만 남기고, 깨진 항목은 버린다", () => {
    for (let i = 0; i < 3; i++) appendReviewLog({ k: `k${i}`, t: i, ok: true, m: "c", b: 1 });
    expect(loadReviewLog()).toHaveLength(3);
    const many = Array.from({ length: REVIEW_LOG_CAP + 10 }, (_, i) => ({ k: `k${i}`, t: i, ok: true, m: "c", b: 1 }));
    expect(normalizeReviewLog(many)).toHaveLength(REVIEW_LOG_CAP);
    expect(normalizeReviewLog([{ k: "x" }, null, { k: "y", t: 1, ok: true, m: "c", b: 9 }])).toEqual([]);
  });
});
