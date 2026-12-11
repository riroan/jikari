import { describe, it, expect } from "vitest";
import { KNOWN_KANJI_BONUS, knownKanjiDifficulty } from "@/lib/known-kanji";

describe("knownKanjiDifficulty", () => {
  const known = new Set(["食", "水", "人"]);
  it("한자를 다 알면 같은 레벨 안에서 쉬워진다", () => {
    expect(knownKanjiDifficulty(1000, "食べる", known)).toBe(1000 - KNOWN_KANJI_BONUS);
    expect(knownKanjiDifficulty(1250, "{人々|ひとびと}", known)).toBe(1250 - KNOWN_KANJI_BONUS); // 々는 앞 글자 반복
  });
  it("모르는 한자가 하나라도 있으면 그대로", () => {
    expect(knownKanjiDifficulty(1000, "飲み水", known)).toBe(1000);
  });
  it("가나만 있는 단어·아는 한자가 없는 사용자는 그대로", () => {
    expect(knownKanjiDifficulty(1500, "さっぱり", known)).toBe(1500);
    expect(knownKanjiDifficulty(1000, "食べる", new Set())).toBe(1000);
  });
  it("후리가나 마크업의 읽기 쪽 가나는 상관없다", () => {
    expect(knownKanjiDifficulty(1000, "{水|みず}を{飲|の}む", known)).toBe(1000);
    expect(knownKanjiDifficulty(1000, "{水|みず}を{食|た}べる", known)).toBe(900);
  });
});
