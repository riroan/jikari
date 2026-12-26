import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  advance,
  markShown,
  markAnswered,
  takeSlow,
  SLOW_CHOICE_MS,
  SLOW_TYPED_MS,
  MAX_THINK_MS,
  cardKey,
  getTodayQueue,
  newLearningState,
  parseCardKey,
  masteryLevel,
  pickMode,
  INTERVALS,
  MAX_INTERVAL_DAYS,
} from "@/lib/srs";
import type { LearningState } from "@/lib/types";

const DAY = 86_400_000;
const NOW = 1_700_000_000_000; // fixed reference time
/** 복습은 시각이 아니라 날짜로 — 그날 새벽 4시. */
const dueOn = (ms: number) => new Date(NOW + ms).setHours(4, 0, 0, 0);

describe("cardKey", () => {
  it("joins mode and id with colon", () => {
    expect(cardKey("kanji", "日")).toBe("kanji:日");
    expect(cardKey("vocab", "食べる")).toBe("vocab:食べる");
  });

  it("roundtrips via parseCardKey", () => {
    const parsed = parseCardKey("sentence:s1");
    expect(parsed.mode).toBe("sentence");
    expect(parsed.cardId).toBe("s1");
  });

  it("parseCardKey handles ids with colons", () => {
    const parsed = parseCardKey("kanji:a:b:c");
    expect(parsed.mode).toBe("kanji");
    expect(parsed.cardId).toBe("a:b:c");
  });
});

describe("advance — correct answer", () => {
  it("box 1 → 2 on correct", () => {
    const s = newLearningState("kanji", "日", NOW);
    const next = advance(s, true, NOW);
    expect(next.box).toBe(2);
    expect(next.nextDue).toBe(dueOn(INTERVALS[2] * DAY));
    expect(next.correctStreak).toBe(1);
    expect(next.lastReviewed).toBe(NOW);
  });

  it("box 5 stays at 5 on correct (cap)", () => {
    const s: LearningState = { ...newLearningState("kanji", "日", NOW), box: 5 };
    const next = advance(s, true, NOW);
    expect(next.box).toBe(5);
    expect(next.nextDue).toBe(dueOn(14 * DAY));
  });
});

describe("advance — 하루에 여러 번", () => {
  it("같은 날 몇 번을 맞혀도 단계는 한 번만 오른다", () => {
    let s = newLearningState("vocab", "v", NOW);
    for (let i = 0; i < 5; i++) s = advance(s, true, NOW + i * 60_000);
    expect(s.box).toBe(2);
    expect(s.nextDue).toBe(dueOn(2 * DAY));
    expect(s.correctStreak).toBe(5);
  });
  it("틀린 뒤 바로 맞혀도 내일 다시 본다", () => {
    const wrong = advance(newLearningState("vocab", "v", NOW), false, NOW);
    const again = advance(wrong, true, NOW + 60_000);
    expect(again.box).toBe(1);
    expect(again.nextDue).toBe(dueOn(DAY));
  });
  it("간격의 절반이 지났으면 조금 일찍 맞혀도 오른다", () => {
    const s = { ...newLearningState("vocab", "v", NOW), box: 3 as const, lastReviewed: NOW - 3 * DAY, nextDue: NOW + DAY };
    expect(advance(s, true, NOW).box).toBe(4);
  });
  it("밤에 공부한 카드는 다음 날 아침에 이미 차례다", () => {
    const night = new Date(2026, 0, 5, 21, 0).getTime();
    const morning = new Date(2026, 0, 6, 8, 0).getTime();
    expect(advance(newLearningState("vocab", "v", night), false, night).nextDue).toBeLessThan(morning);
    const late = new Date(2026, 0, 5, 23, 59).getTime();
    expect(advance(newLearningState("vocab", "v", late), false, late).nextDue - late).toBeGreaterThan(3 * 3600_000);
  });
});

describe("advance — box 5 graduated interval", () => {
  const box5 = (lastReviewed: number): LearningState => ({
    ...newLearningState("kanji", "日", NOW),
    box: 5,
    lastReviewed,
    nextDue: lastReviewed + 14 * DAY,
  });

  it("box 4 → 5 still lands on the 14-day floor", () => {
    const s: LearningState = { ...box5(NOW - 7 * DAY), box: 4 };
    expect(advance(s, true, NOW).nextDue).toBe(dueOn(14 * DAY));
  });

  it("doubles the gap the card survived", () => {
    expect(advance(box5(NOW - 14 * DAY), true, NOW).nextDue).toBe(dueOn(28 * DAY));
    expect(advance(box5(NOW - 28 * DAY), true, NOW).nextDue).toBe(dueOn(56 * DAY));
  });

  it("너무 일찍 다시 맞힌 것은 일정에 영향을 주지 않는다", () => {
    // 랜덤 덱이 하루 만에 다시 낸 카드 — 늘리지도(증거 부족) 줄이지도(90일 → 14일) 않는다.
    const early = box5(NOW - 1 * DAY);
    expect(advance(early, true, NOW)).toMatchObject({ box: 5, nextDue: early.nextDue, lastReviewed: NOW });
    const long = { ...box5(NOW - 3 * DAY), nextDue: NOW + 87 * DAY };
    expect(advance(long, true, NOW).nextDue).toBe(long.nextDue);
  });

  it("caps at MAX_INTERVAL_DAYS", () => {
    expect(advance(box5(NOW - 150 * DAY), true, NOW).nextDue).toBe(dueOn(MAX_INTERVAL_DAYS * DAY));
  });

  it("a wrong answer still resets to tomorrow", () => {
    expect(advance(box5(NOW - 100 * DAY), false, NOW).nextDue).toBe(dueOn(DAY));
  });
});

describe("advance — wrong answer (choice mode, default)", () => {
  it("resets to box 1 and resets streak", () => {
    const s: LearningState = {
      ...newLearningState("kanji", "日", NOW),
      box: 4,
      correctStreak: 3,
    };
    const next = advance(s, false, NOW);
    expect(next.box).toBe(1);
    expect(next.nextDue).toBe(dueOn(DAY));
    expect(next.correctStreak).toBe(0);
  });

  it("explicit choice mode resets to box 1", () => {
    const s: LearningState = {
      ...newLearningState("kanji", "日", NOW),
      box: 5,
      correctStreak: 5,
    };
    const next = advance(s, false, NOW, "choice");
    expect(next.box).toBe(1);
    expect(next.correctStreak).toBe(0);
  });
});

describe("advance — wrong answer (typed mode)", () => {
  it("demotes box by 1 instead of resetting", () => {
    const s: LearningState = {
      ...newLearningState("kanji", "日", NOW),
      box: 5,
      correctStreak: 5,
    };
    const next = advance(s, false, NOW, "typed");
    expect(next.box).toBe(4);
    expect(next.nextDue).toBe(dueOn(DAY));
    expect(next.correctStreak).toBe(0);
  });

  it("box 1 stays at 1 (floor)", () => {
    const s: LearningState = {
      ...newLearningState("kanji", "日", NOW),
      box: 1,
    };
    const next = advance(s, false, NOW, "typed");
    expect(next.box).toBe(1);
  });

  it("box 2 typed wrong → box 1", () => {
    const s: LearningState = {
      ...newLearningState("kanji", "日", NOW),
      box: 2,
    };
    const next = advance(s, false, NOW, "typed");
    expect(next.box).toBe(1);
  });
});

describe("pickMode", () => {
  it("threshold 0 (typing off) is always choice", () => {
    for (const b of [1, 2, 3, 4, 5] as const) expect(pickMode(b, 0)).toBe("choice");
  });
  it("returns 'choice' when box < threshold", () => {
    expect(pickMode(1, 4)).toBe("choice");
    expect(pickMode(3, 4)).toBe("choice");
  });

  it("returns 'typed' when box >= threshold", () => {
    expect(pickMode(4, 4)).toBe("typed");
    expect(pickMode(5, 4)).toBe("typed");
  });

  it("threshold 2 still keeps box 1 in choice", () => {
    expect(pickMode(1, 2)).toBe("choice");
    expect(pickMode(2, 2)).toBe("typed");
  });

  it("threshold 5 keeps box 4 in choice", () => {
    expect(pickMode(4, 5)).toBe("choice");
    expect(pickMode(5, 5)).toBe("typed");
  });
});

describe("getTodayQueue", () => {
  it("returns all due reviews", () => {
    const states: LearningState[] = Array.from({ length: 50 }, (_, i) => ({
      cardKey: `kanji:k${i}`,
      mode: "kanji" as const,
      cardId: `k${i}`,
      box: 2 as const,
      nextDue: NOW - 1000,
      correctStreak: 1,
      lastReviewed: NOW - DAY * 2,
    }));
    const q = getTodayQueue(states, NOW);
    expect(q.due).toHaveLength(50);
    expect(q.new).toHaveLength(0);
  });

  it("returns all new cards", () => {
    const states: LearningState[] = Array.from({ length: 30 }, (_, i) => ({
      cardKey: `kanji:k${i}`,
      mode: "kanji" as const,
      cardId: `k${i}`,
      box: 1 as const,
      nextDue: NOW,
      correctStreak: 0,
      lastReviewed: 0,
    }));
    const q = getTodayQueue(states, NOW);
    expect(q.new).toHaveLength(30);
    expect(q.due).toHaveLength(0);
  });

  it("excludes cards where nextDue is in future", () => {
    const states: LearningState[] = [
      {
        cardKey: "kanji:a",
        mode: "kanji",
        cardId: "a",
        box: 3,
        nextDue: NOW + DAY * 5,
        correctStreak: 2,
        lastReviewed: NOW - DAY,
      },
    ];
    const q = getTodayQueue(states, NOW);
    expect(q.due).toHaveLength(0);
    expect(q.new).toHaveLength(0);
  });

  it("sorts due cards by nextDue ascending", () => {
    const states: LearningState[] = [
      {
        cardKey: "kanji:a",
        mode: "kanji",
        cardId: "a",
        box: 2,
        nextDue: NOW - DAY * 5,
        correctStreak: 1,
        lastReviewed: NOW - DAY * 6,
      },
      {
        cardKey: "kanji:b",
        mode: "kanji",
        cardId: "b",
        box: 2,
        nextDue: NOW - DAY * 10,
        correctStreak: 1,
        lastReviewed: NOW - DAY * 11,
      },
    ];
    const q = getTodayQueue(states, NOW);
    expect(q.due[0].cardId).toBe("b");
    expect(q.due[1].cardId).toBe("a");
  });
});

describe("masteryLevel", () => {
  it("undefined → new", () => {
    expect(masteryLevel(undefined)).toBe("new");
  });

  it("lastReviewed 0 → new", () => {
    const s = newLearningState("kanji", "日", NOW);
    expect(masteryLevel(s)).toBe("new");
  });

  it("box 1-3 reviewed → learning", () => {
    const s: LearningState = {
      ...newLearningState("kanji", "日", NOW),
      box: 2,
      lastReviewed: NOW,
    };
    expect(masteryLevel(s)).toBe("learning");
  });

  it("box 4+ → mastered", () => {
    const s: LearningState = {
      ...newLearningState("kanji", "日", NOW),
      box: 4,
      lastReviewed: NOW,
    };
    expect(masteryLevel(s)).toBe("mastered");
  });
});

describe("hesitation-aware promotion", () => {
  const box3 = { ...newLearningState("vocab", "v", 0), box: 3 as const, lastReviewed: NOW - DAY };
  const timed = (shownMs: number, answeredMs: number, mode: "choice" | "typed" = "choice") => {
    vi.setSystemTime(shownMs);
    markShown();
    vi.setSystemTime(answeredMs);
    return markAnswered(mode);
  };
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("advance: slow correct holds the box at the current interval", () => {
    const next = advance(box3, true, NOW, "choice", true);
    expect(next.box).toBe(3);
    expect(next.nextDue).toBe(dueOn(4 * DAY));
    expect(next.lastReviewed).toBe(NOW);
  });

  it("advance: slow correct at box 5 keeps a graduated gap beyond 14 days", () => {
    const last = NOW - 90 * DAY;
    const grad = { ...box3, box: 5 as const, lastReviewed: last, nextDue: last + 90 * DAY };
    expect(advance(grad, true, NOW, "choice", true).nextDue).toBe(dueOn(90 * DAY));
    const fresh = { ...box3, box: 5 as const, lastReviewed: NOW - 14 * DAY, nextDue: NOW };
    expect(advance(fresh, true, NOW, "choice", true).nextDue).toBe(dueOn(14 * DAY));
  });

  it("advance: fast correct promotes; slow wrong is still a normal miss", () => {
    expect(advance(box3, true, NOW, "choice", false).box).toBe(4);
    expect(advance(box3, false, NOW, "choice", true).box).toBe(1);
    expect(advance(box3, false, NOW, "typed", true).box).toBe(2);
  });

  it("thresholds: choice 8s, typed 15s, inclusive of the limit", () => {
    expect(timed(1000, 1000 + SLOW_CHOICE_MS)).toBe(false);
    expect(timed(1000, 1001 + SLOW_CHOICE_MS)).toBe(true);
    expect(timed(1000, 1000 + SLOW_CHOICE_MS + 1, "typed")).toBe(false);
    expect(timed(1000, 1001 + SLOW_TYPED_MS, "typed")).toBe(true);
  });

  it("a gap beyond 60s is unknown, not slow", () => {
    expect(timed(1000, 1000 + MAX_THINK_MS)).toBe(true);
    expect(timed(1000, 1001 + MAX_THINK_MS)).toBe(false);
  });

  it("a hidden document during the question is never penalised", () => {
    vi.setSystemTime(1000);
    markShown();
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    Object.defineProperty(document, "hidden", { value: false, configurable: true });
    vi.setSystemTime(1000 + 20_000);
    expect(markAnswered("choice")).toBe(false);
  });

  it("markShown resets a stale flag; takeSlow reads and clears", () => {
    expect(timed(1000, 12_000)).toBe(true);
    markShown();
    expect(takeSlow()).toBe(false);
    timed(1000, 12_000);
    expect(takeSlow()).toBe(true);
    expect(takeSlow()).toBe(false);
  });
});

describe("spoken 답의 스케줄", () => {
  it("틀리면 직접 입력처럼 한 단계만 내린다 (4지선다는 1단계로)", async () => {
    const { advance, newLearningState } = await import("@/lib/srs");
    const s = { ...newLearningState("expression", "e1", 0), box: 4 as const, lastReviewed: 1 };
    expect(advance(s, false, 10, "spoken").box).toBe(3);
    expect(advance(s, false, 10, "typed").box).toBe(3);
    expect(advance(s, false, 10, "choice").box).toBe(1);
  });
});
