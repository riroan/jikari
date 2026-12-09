import { describe, expect, it } from "vitest";
import { wordsInText } from "@/lib/passage-words";
import type { VocabCard } from "@/lib/types";

const v = (word: string, reading: string, extra: Partial<VocabCard> = {}): VocabCard =>
  ({ id: word, word, reading, meanings: [], koreanMeanings: [word], jlptLevel: 5, verbGroup: "not_verb", adjGroup: "not_adj", ...extra }) as VocabCard;

describe("wordsInText", () => {
  const vocab = [
    v("日本", "にほん"),
    v("日本語", "にほんご"),
    v("帰る", "かえる", { verbGroup: "godan" }),
    v("一", "いち"),
    v("一日", "いちにち"),
    v("猫", "ねこ"),
    v("ここ", "ここ"),
  ];
  it("finds words in text order, conjugated verbs by their dictionary form", () => {
    expect(wordsInText("一日中日本語を話して、七時に帰りました。ここ", vocab).map((c) => c.word)).toEqual(["一日", "日本語", "帰る"]);
  });
  it("drops a word that only shows up inside a longer one", () => {
    expect(wordsInText("日本語", vocab).map((c) => c.word)).toEqual(["日本語"]);
    expect(wordsInText("日本と日本語", vocab).map((c) => c.word)).toEqual(["日本", "日本語"]);
  });
  it("reads furigana markup and skips a word hidden inside one ruby group (今日中 ≠ 中)", () => {
    const vocab2 = [...vocab, v("中", "なか")];
    expect(wordsInText("{今日中|きょうじゅう}に{帰|かえ}ります", vocab2).map((c) => c.word)).toEqual(["帰る"]);
    expect(wordsInText("{箱|はこ}の{中|なか}", vocab2).map((c) => c.word)).toEqual(["中"]);
  });
});
