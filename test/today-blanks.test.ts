import { describe, expect, it } from "vitest";
import { blanksOf } from "@/lib/today-build";
import type { VocabCard } from "@/lib/types";

const v = (word: string, reading: string, verbGroup: string): VocabCard =>
  ({ id: word, word, reading, meanings: [], koreanMeanings: [], jlptLevel: 5, verbGroup, adjGroup: "not_adj" }) as VocabCard;

describe("오늘의 한 판 — 새 단어에 딸린 문장", () => {
  it("빈칸이 활용형인 문장도 그 단어의 문장이다", () => {
    const vocab = [v("飲む", "のむ", "godan"), v("通う", "かよう", "godan"), v("通る", "とおる", "godan")];
    expect(blanksOf(vocab[0], vocab)).toEqual(expect.arrayContaining(["飲む", "飲んで", "飲みました"]));
    // 通って는 通う인지 通る인지 모르니 쓰지 않는다
    expect(blanksOf(vocab[1], vocab)).not.toContain("通って");
    expect(blanksOf(vocab[1], vocab)).toContain("通います");
  });
});
