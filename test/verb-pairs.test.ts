import { describe, expect, it } from "vitest";
import { pairedSurface, verbPairsOf } from "@/lib/verb-pairs";
import { dictionaryFormOf, inflectionsOf } from "@/lib/inflect";
import type { VocabCard } from "@/lib/types";

const v = (id: string, word: string, reading: string, verbGroup = "godan"): VocabCard =>
  ({ id, word, reading, koreanMeanings: [id], jlptLevel: 5, partOfSpeech: "verb", verbGroup }) as unknown as VocabCard;

describe("verbPairsOf", () => {
  const vocab = [
    v("shimeru", "閉める", "しめる", "ichidan"),
    v("shimaru", "閉まる", "しまる"),
    v("miru", "見る", "みる", "ichidan"),
    v("mitsukaru", "見つかる", "みつかる"),
    v("mitsukeru", "見つける", "みつける", "ichidan"),
    v("deru", "出る", "でる", "ichidan"),
    v("dekakeru", "出かける", "でかける", "ichidan"),
    v("uketoru", "受け取る", "うけとる"),
    v("ukeru", "受ける", "うける", "ichidan"),
    v("wakeru", "分ける", "わける", "ichidan"),
    v("wakaru", "分かる", "わかる"),
    v("mise", "店", "みせ", "not_verb"),
  ];
  const pairs = (id: string) => verbPairsOf(vocab.find((x) => x.id === id)!, vocab).map((x) => x.word);
  it("pairs verbs that differ only in a short okurigana tail", () => {
    expect(pairs("shimeru")).toEqual(["閉まる"]);
    expect(pairs("mitsukaru")).toEqual(["見つける"]);
  });
  it("꼴만 비슷한 다른 동사는 짝이 아니다 (分ける / 分かる)", () => {
    expect(pairs("wakaru")).toEqual([]);
    expect(pairs("wakeru")).toEqual([]);
  });
  it("skips long tails, compound verbs and non-verbs", () => {
    expect(pairs("miru")).toEqual([]);
    expect(pairs("deru")).toEqual([]);
    expect(pairs("ukeru")).toEqual([]);
    expect(pairs("mise")).toEqual([]);
  });
});

describe("pairedSurface", () => {
  const vocab = [
    { ...v("tomaru", "止まる", "とまる"), ruby: "{止|と}まる" },
    { ...v("tomeru", "止める", "とめる", "ichidan"), ruby: "{止|と}める" },
  ] as VocabCard[];
  const byWord = new Map(vocab.map((c) => [c.word, c]));
  it("returns the partner in the same form, with ruby", () => {
    expect(pairedSurface("止まった", vocab, byWord, dictionaryFormOf, inflectionsOf)).toEqual({
      surface: "止めた",
      ruby: "{止|と}めた",
    });
    expect(pairedSurface("止める", vocab, byWord, dictionaryFormOf, inflectionsOf)?.surface).toBe("止まる");
  });
  it("returns null for words with no partner", () => {
    expect(pairedSurface("食べた", vocab, byWord, dictionaryFormOf, inflectionsOf)).toBeNull();
  });
});
