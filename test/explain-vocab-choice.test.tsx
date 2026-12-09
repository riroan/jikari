import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { explainVocabChoice } from "@/components/explain-vocab-choice";
import type { VocabCard } from "@/lib/types";

const v = (id: string, word: string, reading: string, ko: string, ruby?: string): VocabCard => ({
  id, word, reading, ruby, meanings: [], koreanMeanings: [ko], jlptLevel: 5,
});
const vocab = [v("a", "見る", "みる", "보다", "{見|み}る"), v("b", "着る", "きる", "입다", "{着|き}る"), v("c", "切る", "きる", "자르다")];
const text = (n: React.ReactNode) => (n ? render(<>{n}</>).container.textContent : null);

describe("explainVocabChoice", () => {
  it("recall: a ruby choice, a typed word, or a typed reading (even in katakana)", () => {
    expect(text(explainVocabChoice(vocab, vocab[2], "recall", "{見|み}る"))).toContain("보다");
    expect(text(explainVocabChoice(vocab, vocab[2], "recall", "見る"))).toContain("보다");
    expect(text(explainVocabChoice(vocab, vocab[2], "recall", "ミル"))).toContain("보다");
  });

  it("never explains with the card itself, and null when nothing matches", () => {
    // 切る 카드에서 きる를 치면 같은 읽기의 다른 단어(着る)를 짚는다
    expect(text(explainVocabChoice(vocab, vocab[2], "reading", "きる"))).toContain("입다");
    expect(explainVocabChoice(vocab, vocab[0], "recall", "のむ")).toBeNull();
  });

  it("recognition: a Korean meaning maps to its word", () => {
    expect(text(explainVocabChoice(vocab, vocab[0], "recognition", "입다"))).toContain("着る");
  });
});
