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
  ];
  const of = (id: string) => homophonesOf(vocab.find((x) => x.id === id)!, vocab).map((x) => x.word);

  it("lists other spellings with the same reading", () => {
    expect(of("atsui1")).toEqual(["熱い", "厚い"]);
    expect(of("kiru2")).toEqual(["着る"]);
  });
  it("skips kana-only words and words without a partner", () => {
    expect(of("kiru3")).toEqual([]);
    expect(of("hana")).toEqual([]);
  });
});
