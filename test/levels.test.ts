import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXPRESSION_LEVELS, expressionLevel } from "@/lib/expression-levels";
import { averageLevel, countLevels } from "@/lib/levels";
import { bandProgress, overallRating, ratingBand, ratingOf } from "@/lib/rating";

const ids = new Set(
  readdirSync("data/seeds")
    .filter((f) => f.startsWith("expressions-"))
    .flatMap((f) => (JSON.parse(readFileSync(`data/seeds/${f}`, "utf8")) as { id: string }[]).map((c) => c.id)),
);

describe("expression levels", () => {
  it("names only cards that exist, each at one level", () => {
    expect([...EXPRESSION_LEVELS.keys()].filter((id) => !ids.has(id))).toEqual([]);
    const src = readFileSync("lib/expression-levels.ts", "utf8");
    const listed = [...src.matchAll(/`([^`]+)`/g)].flatMap((m) => m[1].trim().split(/\s+/)).filter((w) => /^[a-z]+\d+$/.test(w));
    expect(listed.filter((id, i) => listed.indexOf(id) !== i)).toEqual([]);
    expect(listed.length).toBe(EXPRESSION_LEVELS.size);
  });
  it("spreads cards over N5–N2 with enough to practise at each", () => {
    const counts = countLevels([...ids].map(expressionLevel));
    for (const lv of [5, 4, 3, 2] as const) expect(counts[lv]).toBeGreaterThanOrEqual(20);
  });
});

describe("levels and bands", () => {
  it("averages a unit to one level", () => {
    expect(averageLevel([])).toBeUndefined();
    expect(averageLevel([5, 5, 4])).toBe(5);
    expect(averageLevel([3, 2, 2])).toBe(2);
  });
  it("bandProgress agrees with ratingBand at every rating", () => {
    for (let r = 800; r <= 2200; r++) {
      const { next, left, ratio } = bandProgress(r);
      expect(ratio).toBeGreaterThanOrEqual(0);
      expect(ratio).toBeLessThanOrEqual(1);
      if (next === null) expect(ratingBand(r)).toBe(1);
      else expect(ratingBand(r + left + 1)).toBe(next);
    }
  });
  it("조사 falls back to 문장, everything else to N5", () => {
    expect(ratingOf({ sentence: 1400 }, "particle")).toBe(1400);
    expect(ratingOf({ sentence: 1400, particle: 1200 }, "particle")).toBe(1200);
    expect(ratingOf({}, "kanji")).toBe(1000);
    expect(overallRating({})).toBe(1000);
  });
});
