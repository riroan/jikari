import { describe, expect, it } from "vitest";
import { relatedByKanji } from "@/lib/kanji-words";
import type { VocabCard } from "@/lib/types";

const v = (id: string, word: string, jlptLevel = 5): VocabCard =>
  ({ id, word, reading: "", koreanMeanings: [], jlptLevel, partOfSpeech: "noun", verbGroup: "not_verb" }) as unknown as VocabCard;

describe("relatedByKanji", () => {
  const vocab = [v("a", "店員"), v("b", "店長"), v("c", "喫茶店", 4), v("d", "会員"), v("e", "全員"), v("f", "店"), v("g", "員")];
  it("lists other words per kanji, skipping the word itself and single-kanji cards", () => {
    expect(relatedByKanji(vocab[0], vocab).map((x) => x.word)).toEqual(["店長", "喫茶店", "会員", "全員"]);
  });
  it("caps the total and skips kana", () => {
    expect(relatedByKanji(v("z", "お店"), vocab, 2, 1).map((x) => x.word)).toEqual(["店員"]);
  });
});
