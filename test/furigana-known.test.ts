import { describe, expect, it } from "vitest";
import { kanjiReadings, readingIsKnown, type KnownKanji } from "@/lib/furigana-known";

const k = (on: string[], kun: string[]) => kanjiReadings({ onReadings: on, kunReadings: kun });
const table: KnownKanji = {
  known: new Set(["学", "生", "食", "今", "日", "人", "学", "校", "時", "間", "山", "川"]),
  readings: new Map([
    ["学", k(["ガク"], ["まな.ぶ"])],
    ["生", k(["セイ", "ショウ"], ["い.きる", "う.まれる", "なま"])],
    ["食", k(["ショク"], ["た.べる"])],
    ["今", k(["コン", "キン"], ["いま"])],
    ["日", k(["ニチ", "ジツ"], ["ひ", "-か"])],
    ["人", k(["ジン", "ニン"], ["ひと"])],
    ["校", k(["コウ"], [])],
    ["時", k(["ジ"], ["とき"])],
    ["間", k(["カン", "ケン"], ["あいだ", "ま"])],
    ["山", k(["サン"], ["やま"])],
    ["川", k(["セン"], ["かわ"])],
  ]),
};

describe("readingIsKnown", () => {
  it("hides readings that the kanji's own readings explain", () => {
    expect(readingIsKnown("学生", "がくせい", table)).toBe(true);
    expect(readingIsKnown("食", "た", table)).toBe(true);
    expect(readingIsKnown("時間", "じかん", table)).toBe(true);
  });

  it("allows rendaku and gemination", () => {
    expect(readingIsKnown("山川", "やまがわ", table)).toBe(true);
    expect(readingIsKnown("学校", "がっこう", table)).toBe(true);
    expect(readingIsKnown("人々", "ひとびと", table)).toBe(true);
  });

  it("a stem covered by an undotted kun reading (いく → {行|い}く)", () => {
    const t: KnownKanji = { known: new Set(["行", "食"]), readings: new Map([["行", k(["コウ"], ["いく"])], ["食", k(["ショク"], ["たべる"])]]) };
    expect(readingIsKnown("行", "い", t)).toBe(true);
    expect(readingIsKnown("食", "た", t)).toBe(true);
    expect(readingIsKnown("食", "たべる", t)).toBe(true);
  });

  it("keeps irregular readings and unknown kanji", () => {
    expect(readingIsKnown("今日", "きょう", table)).toBe(false);
    expect(readingIsKnown("一人", "ひとり", table)).toBe(false);
    expect(readingIsKnown("今", "き", table)).toBe(false);
  });
});
