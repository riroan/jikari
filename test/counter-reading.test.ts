import { describe, expect, it } from "vitest";
import { counterReading, kanjiNumber } from "@/lib/counter-reading";

describe("kanjiNumber", () => {
  it("parses kanji numerals", () => {
    expect(kanjiNumber("三")).toBe(3);
    expect(kanjiNumber("二十")).toBe(20);
    expect(kanjiNumber("九百")).toBe(900);
    expect(kanjiNumber("一万二千三百")).toBe(12300);
    expect(kanjiNumber("十五")).toBe(15);
    expect(kanjiNumber("三冊")).toBeNull();
  });
});

describe("counterReading", () => {
  it.each([
    ["三冊", "さんさつ"],
    ["八冊", "はっさつ"],
    ["二十本", "にじゅっぽん"],
    ["二十三本", "にじゅうさんぼん"],
    ["八杯", "はっぱい"],
    ["八枚", "はちまい"],
    ["五人", "ごにん"],
    ["四人", "よにん"],
    ["二人", "ふたり"],
    ["二十歳", "はたち"],
    ["九百円", "きゅうひゃくえん"],
    ["四千円", "よんせんえん"],
    ["七時半", "しちじはん"],
    ["四時半", "よじはん"],
    ["何匹", "なんびき"],
    ["何冊", "なんさつ"],
  ])("%s → %s", (w, r) => expect(counterReading(w)).toBe(r));

  it("returns null for unknown shapes", () => {
    expect(counterReading("三日")).toBeNull();
    expect(counterReading("景色")).toBeNull();
    expect(counterReading("百冊")).toBeNull();
  });
});
