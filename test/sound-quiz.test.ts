import { describe, expect, it } from "vitest";
import { generateSoundSeriesQuiz } from "@/lib/sound-quiz";
import type { KanjiCard } from "@/lib/types";

const k = (kanji: string, on: string[]): KanjiCard => ({
  id: kanji, kanji, onReadings: on, kunReadings: [], meanings: ["x"], jlptLevel: 4, koreanHanja: kanji, koreanSound: ["가"], koreanMeaning: "x",
});

describe("generateSoundSeriesQuiz", () => {
  const cards = [k("晴", ["せい"]), k("青", ["せい"]), k("清", ["せい"]), k("精", ["せい"]), k("明", ["めい"]), k("暗", ["あん"]), k("海", ["かい"]), k("店", ["てん"]), k("山", ["さん"])];
  const by = new Map(cards.map((c) => [c.kanji, c]));
  const pool = cards.map((c) => c.kanji);
  it("asks the shared on reading of a sound series", () => {
    const q = generateSoundSeriesQuiz(cards[0], by, pool, 7)!;
    expect(q.kanji[0]).toBe("晴");
    expect(q.kanji).toContain("青");
    expect(q.correct).toBe("せい");
    expect(q.choices).toHaveLength(4);
    expect(new Set(q.choices).size).toBe(4);
    expect(q.choices).toContain("せい");
  });
  it("returns null without a series of two or more", () => {
    expect(generateSoundSeriesQuiz(cards[4], by, pool, 1)).toBeNull();
  });
});
