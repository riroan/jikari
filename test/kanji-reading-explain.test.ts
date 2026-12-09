import { describe, expect, it } from "vitest";
import { explainKanjiReading } from "@/lib/kanji-reading-explain";
import type { KanjiCard } from "@/lib/types";

const k = (id: string, kanji: string, on: string[], kun: string[]): KanjiCard => ({
  id, kanji, onReadings: on, kunReadings: kun, meanings: [], jlptLevel: 5, koreanHanja: kanji, koreanSound: [], koreanMeaning: "",
});

describe("explainKanjiReading", () => {
  const sei = k("1", "生", ["せい", "しょう"], ["い.きる", "う.まれる", "なま"]);
  const all = [sei, k("2", "正", ["せい", "しょう"], ["ただ.しい"]), k("3", "青", ["せい"], ["あお"])];
  it("points out the card's own reading of the other type", () => {
    expect(explainKanjiReading(all, sei, "on", "なま")).toEqual({ kind: "other-type", label: "훈독" });
    expect(explainKanjiReading(all, sei, "on", "いきる")).toEqual({ kind: "other-type", label: "훈독" });
    expect(explainKanjiReading(all, sei, "kun", "セイ")).toEqual({ kind: "other-type", label: "음독" });
  });
  it("otherwise names other kanji read that way", () => {
    const sho = k("4", "小", ["しょう"], ["ちい.さい"]);
    expect(explainKanjiReading([...all, sho], sho, "on", "せい")).toEqual({ kind: "owners", kanji: ["生", "正", "青"] });
    expect(explainKanjiReading(all, sei, "on", "ぬ")).toBeNull();
  });
});
