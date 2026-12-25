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

describe("dictionaryFormOf — words that are dictionary forms themselves", () => {
  it("does not read 開ける as the potential form of 開く when 開ける is a word", async () => {
    const { dictionaryFormOf } = await import("@/lib/inflect");
    const w = (id: string, word: string, reading: string, verbGroup: string) =>
      ({ id, word, reading, koreanMeanings: [id], jlptLevel: 5, partOfSpeech: "verb", verbGroup }) as never;
    const vocab = [w("aku", "開く", "あく", "godan"), w("akeru", "開ける", "あける", "ichidan")];
    expect(dictionaryFormOf("開ける", vocab)).toBeNull();
    expect(dictionaryFormOf("開けて", vocab)?.card).toMatchObject({ id: "akeru" });
  });

  it("수동형·사역형을 다시 활용한 꼴도 원형으로 되돌린다", () => {
    const vs = [v("uragiru", "裏切る", "うらぎる", { verbGroup: "godan" }), v("umu", "生む", "うむ", { verbGroup: "godan" }), v("umareru", "生まれる", "うまれる", { verbGroup: "ichidan" }), v("taberu", "食べる", "たべる", { verbGroup: "ichidan" })];
    expect(dictionaryFormOf("裏切られて", vs)).toMatchObject({ card: { id: "uragiru" }, label: "수동형 て형" });
    expect(dictionaryFormOf("食べられない", vs)?.label).toBe("가능·수동형 부정");
    // 生まれて는 生む의 수동형이 아니라 生まれる
    expect(dictionaryFormOf("生まれて", vs)).toMatchObject({ card: { id: "umareru" } });
  });
});
