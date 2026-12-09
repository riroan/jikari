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
  it("shows both words when a form belongs to two (通って: 通る / 通う)", () => {
    const two = [v("通る", "とおる", "지나가다", "godan"), v("通う", "かよう", "다니다", "godan")];
    const { container } = render(<>{explainSentenceChoice(two, new Map(two.map((c) => [c.word, c])), "{通|かよ}って")}</>);
    expect(container.textContent).toBe("通るとおる · 지나가다 / 通うかよう · 다니다 · て형");
  });
  it("reads a counter word that has no card", () => {
    const { container } = render(<>{explainSentenceChoice(vocab, byWord, "{三冊|さんさつ}")}</>);
    expect(container.textContent).toBe("三冊さんさつ");
  });
  it("marks the blank's transitive/intransitive partner", () => {
    const verbs = [
      { ...v("止まる", "とまる", "멈추다", "godan"), ruby: "{止|と}まる" },
      { ...v("止める", "とめる", "세우다", "ichidan"), ruby: "{止|と}める" },
    ] as VocabCard[];
    const m = new Map(verbs.map((c) => [c.word, c]));
    const { container } = render(<>{explainSentenceChoice(verbs, m, "{止|と}めた", "止まった")}</>);
    expect(container.textContent).toMatch(/· 짝 동사 〜を$/);
  });
  it("marks a pick that only sounds like the blank (会った ↔ 合った)", () => {
    const pair = [v("会う", "あう", "만나다", "godan"), v("合う", "あう", "맞다", "godan")];
    const m = new Map(pair.map((c) => [c.word, c]));
    const { container } = render(<>{explainSentenceChoice(pair, m, "{合|あ}った", "会った")}</>);
    expect(container.textContent).toMatch(/· 같은 소리$/);
  });
  it("returns null for words without a card", () => {
    expect(explainSentenceChoice(vocab, byWord, "泳いで")).toBeNull();
  });
});
