import { describe, it, expect } from "vitest";
import { parseBackup, summarizeBackup } from "@/lib/import";
import type { PersistedState } from "@/lib/types";
import { SCHEMA_VERSION } from "@/lib/types";

const validState: PersistedState = {
  schemaVersion: SCHEMA_VERSION,
  learningStates: {
    "kanji:日": {
      cardKey: "kanji:日",
      mode: "kanji",
      cardId: "日",
      box: 2,
      nextDue: 1700000000000,
      correctStreak: 1,
      lastReviewed: 1699913600000,
    },
  },
  heatmap: { "2026-04-17": 5 },
  lastActiveAt: 1700000000000,
  currentStreak: 3,
  quizStats: { kanji: { correct: 7, wrong: 2 } },
  ratings: { kanji: 1180 },
  settings: {
    theme: "light",
    showFurigana: true,
    typingThresholdBox: 4, dailyGoal: 20,
  },
};

describe("parseBackup", () => {
  it("accepts a valid backup", () => {
    const result = parseBackup(JSON.stringify(validState));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.schemaVersion).toBe(SCHEMA_VERSION);
    }
  });

  it("pads ratings on a pre-v6 backup that predates them", () => {
    const { ratings: _ratings, ...v5Backup } = validState;
    const result = parseBackup(JSON.stringify(v5Backup));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.ratings).toEqual({});
  });

  it("rejects invalid JSON", () => {
    const result = parseBackup("{not json");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("JSON parse failed");
    }
  });

  it("rejects missing required fields", () => {
    const incomplete = { schemaVersion: 1 };
    const result = parseBackup(JSON.stringify(incomplete));
    expect(result.ok).toBe(false);
  });

  it("rejects invalid box value", () => {
    const bad = {
      ...validState,
      learningStates: {
        "kanji:日": {
          ...validState.learningStates["kanji:日"],
          box: 7, // out of range
        },
      },
    };
    const result = parseBackup(JSON.stringify(bad));
    expect(result.ok).toBe(false);
  });

  it("rejects invalid heatmap key format", () => {
    const bad = {
      ...validState,
      heatmap: { "not-a-date": 5 },
    };
    const result = parseBackup(JSON.stringify(bad));
    expect(result.ok).toBe(false);
  });

  it("rejects negative counts", () => {
    const bad = {
      ...validState,
      heatmap: { "2026-04-17": -1 },
    };
    const result = parseBackup(JSON.stringify(bad));
    expect(result.ok).toBe(false);
  });

  it("rejects unknown mode", () => {
    const bad = {
      ...validState,
      learningStates: {
        "weird:日": {
          cardKey: "weird:日",
          mode: "weird",
          cardId: "日",
          box: 1,
          nextDue: 0,
          correctStreak: 0,
          lastReviewed: 0,
        },
      },
    };
    const result = parseBackup(JSON.stringify(bad));
    expect(result.ok).toBe(false);
  });

  it("rejects backup with newer schema than app", () => {
    const future = { ...validState, schemaVersion: 999 };
    const result = parseBackup(JSON.stringify(future));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("newer than app");
    }
  });

  it("accepts backup with theme dark", () => {
    const dark = { ...validState, settings: { ...validState.settings, theme: "dark" as const } };
    const result = parseBackup(JSON.stringify(dark));
    expect(result.ok).toBe(true);
  });

  it("accepts backup with theme system", () => {
    const sys = { ...validState, settings: { ...validState.settings, theme: "system" as const } };
    const result = parseBackup(JSON.stringify(sys));
    expect(result.ok).toBe(true);
  });

  it("accepts learning states for adjective / grammar / expression modes", () => {
    const wide = {
      ...validState,
      learningStates: {
        ...validState.learningStates,
        "adjective:i:寒い": {
          cardKey: "adjective:i:寒い",
          mode: "adjective" as const,
          cardId: "i:寒い",
          box: 1, nextDue: 0, correctStreak: 0, lastReviewed: 0,
        },
        "grammar:pattern:p1": {
          cardKey: "grammar:pattern:p1",
          mode: "grammar" as const,
          cardId: "pattern:p1",
          box: 1, nextDue: 0, correctStreak: 0, lastReviewed: 0,
        },
        "expression:e1": {
          cardKey: "expression:e1",
          mode: "expression" as const,
          cardId: "e1",
          box: 1, nextDue: 0, correctStreak: 0, lastReviewed: 0,
        },
      },
    };
    const result = parseBackup(JSON.stringify(wide));
    expect(result.ok).toBe(true);
  });

  it("defaults dailyGoal to 20 on a backup that predates it", () => {
    const { dailyGoal: _g, ...oldSettings } = validState.settings;
    const result = parseBackup(JSON.stringify({ ...validState, settings: oldSettings }));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.settings.dailyGoal).toBe(20);
  });

  it("round-trips export -> import including dailyGoal", () => {
    const state = { ...validState, settings: { ...validState.settings, dailyGoal: 50 as const } };
    const result = parseBackup(JSON.stringify(state, null, 2));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state).toEqual(state);
  });

  it("returns Korean messages on failure", () => {
    const r = parseBackup("{nope");
    expect(!r.ok && /[가-힣]/.test(r.message)).toBe(true);
  });

  it("summarizes counts for the restore preview", () => {
    expect(summarizeBackup(validState)).toEqual({
      cards: 1, streak: 3, studyDays: 1, lastActiveAt: 1700000000000, dailyGoal: 20,
    });
  });
});

describe("backup extras (device-local)", () => {
  const withExtras = (extras: unknown) => JSON.stringify({ ...validState, extras });

  it("old backup without extras imports fine", () => {
    const r = parseBackup(JSON.stringify(validState));
    expect(r.ok && r.extras).toBeUndefined();
  });

  it("malformed extras are ignored, main state still imports", () => {
    for (const bad of ["x", 5, [], { v: 99 }, { v: 1, misses: "no", memos: {}, readingWeak: 3 }]) {
      const r = parseBackup(withExtras(bad));
      expect(r.ok).toBe(true);
    }
  });

  it("filters bad entries and applies caps", () => {
    const misses = [
      { key: "kanji:日", count: 2, last: 5 },
      { key: 1, count: 2, last: 5 },
      ...Array.from({ length: 400 }, (_, i) => ({ key: `vocab:${i}`, count: 1, ok: 0, last: i })),
    ];
    const memos = [
      { key: "a", text: "x".repeat(500), at: 1 },
      { key: "b", text: "  ", at: 2 },
      { key: "c", text: 1, at: 3 },
    ];
    const r = parseBackup(withExtras({ v: 1, misses, memos, readingWeak: ["s1", 2, "s2"] }));
    if (!r.ok || !r.extras) throw new Error("expected extras");
    expect(r.extras.misses).toHaveLength(300);
    expect(r.extras.misses![0].last).toBe(399);
    expect(r.extras.memos).toEqual([{ key: "a", text: "x".repeat(300), at: 1 }]);
    expect(r.extras.readingWeak).toEqual(["s1", "s2"]);
  });
});
