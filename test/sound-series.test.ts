import { describe, expect, it } from "vitest";
import { soundSeries } from "@/lib/kanji-parts";

const k = (kanji: string, on: string[]) => ({ kanji, onReadings: on });

describe("soundSeries", () => {
  const cards = [k("晴", ["せい"]), k("青", ["せい", "しょう"]), k("清", ["せい", "しょう"]), k("精", ["せい"]), k("明", ["めい"]), k("暗", ["あん"])];
  const by = new Map(cards.map((c) => [c.kanji, c]));
  const pool = cards.map((c) => c.kanji);
  it("groups kanji sharing the sound part and an on reading, the part itself first", () => {
    expect(soundSeries(cards[0], by, pool)).toEqual([{ reading: "せい", kanji: ["青", "清", "精"] }]);
  });
  it("ignores kanji that only share a meaning radical (日)", () => {
    expect(soundSeries(k("明", ["めい"]), by, pool)).toEqual([]);
  });
});
