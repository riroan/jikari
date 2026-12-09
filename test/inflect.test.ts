import { describe, expect, it } from "vitest";
import { dictionaryFormOf, inflectionsOf } from "@/lib/inflect";
import type { VocabCard } from "@/lib/types";

const v = (id: string, word: string, reading: string, extra: Partial<VocabCard>): VocabCard => ({
  id, word, reading, meanings: [], koreanMeanings: [id], jlptLevel: 5, ...extra,
});
const vocab = [
  v("taberu", "食べる", "たべる", { verbGroup: "ichidan" }),
  v("shizuka", "静か", "しずか", { adjGroup: "na_adj" }),
  v("neko", "猫", "ねこ", {}),
];

describe("inflect", () => {
  it("maps a conjugated blank back to its dictionary word with the form name", () => {
    expect(dictionaryFormOf("食べた", vocab)).toMatchObject({ card: { id: "taberu" }, label: "과거형" });
    expect(dictionaryFormOf("たべています", vocab)?.label).toContain("ています");
    expect(dictionaryFormOf("食べませんでした", vocab)?.label).toBe("정중 과거부정");
    expect(dictionaryFormOf("静かな", vocab)?.card.id).toBe("shizuka");
  });

  it("null for the dictionary form itself and for unknown words", () => {
    expect(dictionaryFormOf("食べる", vocab)).toBeNull();
    expect(dictionaryFormOf("猫", vocab)).toBeNull();
    expect(dictionaryFormOf("のんだ", vocab)).toBeNull();
  });

  it("skips forms shared by two words and the imperative", () => {
    const vs = [v("iku", "行く", "いく", { verbGroup: "godan" }), v("okonau", "行う", "おこなう", { verbGroup: "godan" }), v("hairu", "入る", "はいる", { verbGroup: "godan" })];
    expect(dictionaryFormOf("行った", vs)).toBeNull();
    expect(dictionaryFormOf("いった", vs)?.card.id).toBe("iku");
    expect(dictionaryFormOf("入れ", vs)).toBeNull();
  });

  it("nouns have no inflections", () => {
    expect(inflectionsOf(vocab[2])).toEqual([]);
  });
});
