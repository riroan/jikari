import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { explainSentenceChoice } from "@/components/explain-sentence-choice";
import type { VocabCard } from "@/lib/types";

const v = (word: string, reading: string, ko: string, verbGroup = "not_verb"): VocabCard =>
  ({ id: word, word, reading, koreanMeanings: [ko], jlptLevel: 5, verbGroup, adjGroup: "not_adj", ruby: `{${word.replace(/[ぁ-ん]+$/, "")}|x}` }) as unknown as VocabCard;

describe("explainSentenceChoice", () => {
  const vocab = [v("止める", "とめる", "세우다", "ichidan"), v("切符", "きっぷ", "표")];
  const byWord = new Map(vocab.map((c) => [c.word, c]));
  it("explains a plain word", () => {
    const { container } = render(<>{explainSentenceChoice(vocab, byWord, "{切符|きっぷ}")}</>);
    expect(container.textContent).toBe("切符きっぷ · 표");
  });
  it("traces a conjugated choice back to its dictionary form", () => {
    const { container } = render(<>{explainSentenceChoice(vocab, byWord, "{止|と}めた")}</>);
    expect(container.textContent).toMatch(/^止めるとめる · 세우다 · /);
  });
  it("finds a kana-written choice by its reading", () => {
    const { container } = render(<>{explainSentenceChoice(vocab, byWord, "きっぷ")}</>);
    expect(container.textContent).toBe("切符きっぷ · 표");
  });
  it("reads a counter word that has no card", () => {
    const { container } = render(<>{explainSentenceChoice(vocab, byWord, "{三冊|さんさつ}")}</>);
    expect(container.textContent).toBe("三冊さんさつ");
  });
  it("returns null for words without a card", () => {
    expect(explainSentenceChoice(vocab, byWord, "泳いで")).toBeNull();
  });
});
