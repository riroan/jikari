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

  it("marks a pick that is the card's transitive/intransitive partner", () => {
    const verbs = [
      { ...v("tomaru", "止まる", "とまる", "멈추다", "{止|と}まる"), verbGroup: "godan" },
      { ...v("tomeru", "止める", "とめる", "세우다", "{止|と}める"), verbGroup: "ichidan" },
    ] as VocabCard[];
    expect(text(explainVocabChoice(verbs, verbs[0], "recall", "{止|と}める"))).toBe("止めるとめる → 세우다 · 짝 동사 〜を");
    expect(text(explainVocabChoice(verbs, verbs[0], "recognition", "세우다"))).toContain("짝 동사");
  });

  it("marks a recall pick that only shares the card's sound (着る ↔ 切る)", () => {
    expect(text(explainVocabChoice(vocab, vocab[2], "recall", "{着|き}る"))).toBe("着るきる → 입다 · 같은 소리");
    expect(text(explainVocabChoice(vocab, vocab[2], "recall", "{見|み}る"))).not.toContain("같은 소리");
  });
});

describe("헷갈리는 단어 쌍", () => {
  it("借りる를 물었는데 貸す를 고르면 차이를 짚는다", () => {
    const mk = (word: string, ko: string): VocabCard => ({ id: word, word, reading: word, meanings: [], koreanMeanings: [ko], jlptLevel: 5, verbGroup: "godan", adjGroup: "not_adj" });
    const borrow = mk("借りる", "빌리다");
    const lend = mk("貸す", "빌려주다");
    const { container } = render(<>{explainVocabChoice([borrow, lend], borrow, "recall", "貸す")}</>);
    expect(container.textContent).toContain("헷갈리는 짝");
    expect(container.textContent).toContain("내 것을 빌려줌");
  });
});
