import { describe, expect, it } from "vitest";
import { baseWordOf } from "@/lib/base-word";
import type { VocabCard } from "@/lib/types";

const v = (word: string, reading: string, verbGroup = "not_verb", adjGroup = "not_adj"): VocabCard =>
  ({ id: word, word, reading, koreanMeanings: [word], jlptLevel: 5, verbGroup, adjGroup, ruby: word }) as unknown as VocabCard;

describe("baseWordOf", () => {
  const vocab = [v("切る", "きる", "godan"), v("泳ぐ", "およぐ", "godan"), v("辞書", "じしょ"), v("長い", "ながい", "not_verb", "i_adj")];
  const byWord = new Map(vocab.map((c) => [c.word, c]));
  const base = (w: string) => {
    const b = baseWordOf(w, vocab, byWord);
    return b && [b.card.word, b.label === null ? null : "conj", b.tail ?? null];
  };
  it("returns the word itself, or the dictionary form with its form label", () => {
    expect(base("辞書")).toEqual(["辞書", null, null]);
    expect(base("切った")).toEqual(["切る", "conj", null]);
  });
  it("resolves bare stems, noun + kana tails and kana spellings", () => {
    expect(base("切り")).toEqual(["切る", null, null]);
    expect(base("泳が")).toEqual(["泳ぐ", null, null]);
    expect(base("辞書のため")).toEqual(["辞書", null, "のため"]);
    expect(base("ながい")).toEqual(["長い", null, null]);
  });
  it("returns null for unknown words", () => {
    expect(base("ランニング")).toBeNull();
    // 명사 뒤 아무 가나는 아니다: 空いて ≠ 空(そら) + いて
    expect(baseWordOf("空いて", [v("空", "そら")], new Map([["空", v("空", "そら")]]))).toBeNull();
  });
});

describe("baseWordOf polite tails", () => {
  const v = (word: string, reading: string, extra = {}) =>
    ({ id: word, word, reading, meanings: [], koreanMeanings: [], jlptLevel: 5, verbGroup: "not_verb", adjGroup: "not_adj", ...extra }) as VocabCard;
  const vocab = [v("吸う", "すう", { verbGroup: "godan" }), v("細い", "ほそい", { adjGroup: "i_adj" })];
  const by = new Map(vocab.map((c) => [c.word, c]));
  it("reads a noun + する form back to the noun", () => {
    const n = [v("入学", "にゅうがく")];
    expect(baseWordOf("入学しました", n, new Map(n.map((c) => [c.word, c])))).toMatchObject({ card: { word: "入学" }, tail: "しました" });
  });
  it("reads 〜ましょう back to the verb and 〜かったです to the adjective", () => {
    expect(baseWordOf("吸いましょう", vocab, by)?.card.word).toBe("吸う");
    expect(baseWordOf("細かったです", vocab, by)).toMatchObject({ card: { word: "細い" }, label: "과거형" });
  });
  it("읽기만 같은 딴 말로 되돌리지 않는다", () => {
    const n = [v("舌", "した"), v("二", "に"), v("書く", "かく"), v("描く", "かく"), v("長い", "ながい")];
    const m = new Map(n.map((c) => [c.word, c]));
    for (const w of ["した", "に", "かく"]) expect(baseWordOf(w, n, m), w).toBeNull();
    expect(baseWordOf("ながい", n, m)?.card.word).toBe("長い");
  });
});
