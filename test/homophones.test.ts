import { describe, expect, it } from "vitest";
import { homophonesOf } from "@/lib/homophones";
import type { VocabCard } from "@/lib/types";

const v = (id: string, word: string, reading: string): VocabCard =>
  ({ id, word, reading, koreanMeanings: [id], jlptLevel: 5 }) as unknown as VocabCard;

describe("homophonesOf", () => {
  const vocab = [
    v("atsui1", "暑い", "あつい"),
    v("atsui2", "熱い", "あつい"),
    v("atsui3", "厚い", "あつい"),
    v("atsui1b", "暑い", "あつい"),
    v("kiru1", "着る", "きる"),
    v("kiru2", "切る", "きる"),
    v("kiru3", "きる", "きる"),
    v("hana", "花", "はな"),
    v("kaze1", "風", "かぜ"),
    v("kaze2", "風邪", "かぜ"),
    v("shinagire1", "品切", "しなぎれ"),
    v("shinagire2", "品切れ", "しなぎれ"),
  ];
  const of = (id: string) => homophonesOf(vocab.find((x) => x.id === id)!, vocab).map((x) => x.word);

  it("lists other spellings with the same reading", () => {
    expect(of("atsui1")).toEqual(["熱い", "厚い"]);
    expect(of("kiru2")).toEqual(["着る"]);
  });
  it("같은 말의 다른 표기는 빼고, 한자가 늘어난 다른 말은 남긴다", () => {
    expect(of("shinagire1")).toEqual([]);
    expect(of("kaze1")).toEqual(["風邪"]);
  });
  it("skips kana-only words and words without a partner", () => {
    expect(of("kiru3")).toEqual([]);
    expect(of("hana")).toEqual([]);
  });
});
