import { describe, expect, it } from "vitest";
import { verbPairsOf } from "@/lib/verb-pairs";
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
    v("mise", "店", "みせ", "not_verb"),
  ];
  const pairs = (id: string) => verbPairsOf(vocab.find((x) => x.id === id)!, vocab).map((x) => x.word);
  it("pairs verbs that differ only in a short okurigana tail", () => {
    expect(pairs("shimeru")).toEqual(["閉まる"]);
    expect(pairs("mitsukaru")).toEqual(["見つける"]);
  });
  it("skips long tails, compound verbs and non-verbs", () => {
    expect(pairs("miru")).toEqual([]);
    expect(pairs("deru")).toEqual([]);
    expect(pairs("ukeru")).toEqual([]);
    expect(pairs("mise")).toEqual([]);
  });
});
