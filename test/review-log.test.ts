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

describe("recentStats", () => {
  it("최근 7일만, 선택/타이핑 나눠 정답률", async () => {
    const { recentStats } = await import("@/lib/review-log");
    const now = 10 * 86_400_000;
    const log = [
      ...Array.from({ length: 20 }, (_, i) => ({ k: "a", t: now - 3600_000 * (i + 1), ok: i % 4 !== 0, m: "c" as const, b: 1 })),
      ...Array.from({ length: 10 }, (_, i) => ({ k: "b", t: now - 3600_000 * (i + 1), ok: i % 2 === 0, m: "t" as const, b: 3 })),
      { k: "old", t: now - 30 * 86_400_000, ok: false, m: "c" as const, b: 1 },
    ];
    const s = recentStats(log, now)!;
    expect(s.answers).toBe(30);
    expect(s.choice).toEqual({ n: 20, accuracy: 75 });
    expect(s.typed).toEqual({ n: 10, accuracy: 50 });
    expect(recentStats(log.slice(0, 5), now)).toBeNull();
  });
});

describe("accuracyTrend", () => {
  // 로컬 정오 — 날짜 경계와 멀리
  const noon = (y: number, m: number, d: number, h = 12) => new Date(y, m, d, h).getTime();
  const e = (k: string, t: number, ok: boolean, b = 1) => ({ k, t, ok, m: "c" as const, b });

  it("하루 한 칸(오늘이 마지막), 답 없는 날은 null, 범위 밖은 뺀다", async () => {
    const { accuracyTrend } = await import("@/lib/review-log");
    const now = noon(2026, 11, 20);
    const log = [
      ...Array.from({ length: 10 }, (_, i) => e("kanji:a", noon(2026, 11, 20, 9), i < 8)),
      ...Array.from({ length: 10 }, (_, i) => e("vocab:b", noon(2026, 11, 18, 23), i < 5)),
      ...Array.from({ length: 4 }, () => e("kanji:c", noon(2026, 10, 21, 0) + 60_000, true)),
      e("kanji:old", noon(2026, 10, 20, 23), false),
      e("kanji:future", now + 1, false),
    ];
    const s = accuracyTrend(log, now)!;
    expect(s.days).toHaveLength(30);
    expect(s.start).toBe(new Date(2026, 10, 21).getTime());
    expect(s.days[29]).toEqual({ n: 10, accuracy: 80 });
    expect(s.days[27]).toEqual({ n: 10, accuracy: 50 });
    expect(s.days[28]).toEqual({ n: 0, accuracy: null });
    expect(s.days[0]).toEqual({ n: 4, accuracy: 100 });
    expect(s.answers).toBe(24);
    expect(s.accuracy).toBe(Math.round((17 / 24) * 100));
  });

  it("과목별은 답변 많은 순, 5개 미만 과목은 뺀다; 1–2단계 vs 4–5단계", async () => {
    const { accuracyTrend } = await import("@/lib/review-log");
    const now = noon(2026, 11, 20);
    const log = [
      ...Array.from({ length: 12 }, (_, i) => e("vocab:v", now - 3600_000, i < 9, 1)),
      ...Array.from({ length: 8 }, (_, i) => e("conjugation:c:te", now - 3600_000, i < 4, 4)),
      ...Array.from({ length: 4 }, () => e("grammar:g", now - 3600_000, true, 3)),
    ];
    const s = accuracyTrend(log, now)!;
    expect(s.modes).toEqual([
      { mode: "vocab", n: 12, accuracy: 75 },
      { mode: "conjugation", n: 8, accuracy: 50 },
    ]);
    expect(s.young).toEqual({ n: 12, accuracy: 75 });
    expect(s.mature).toEqual({ n: 8, accuracy: 50 });
  });

  it("기록이 min개 미만이면 null", async () => {
    const { accuracyTrend } = await import("@/lib/review-log");
    const now = noon(2026, 11, 20);
    expect(accuracyTrend([e("kanji:a", now, true)], now)).toBeNull();
    expect(accuracyTrend([], now)).toBeNull();
  });
});
