import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { explainGrammarChoice, explainParticleChoice } from "@/components/explain-grammar-choice";
import type { GrammarCard } from "@/lib/types";

const pattern = (id: string, p: string, meaningKo: string): GrammarCard => ({
  id, type: "pattern", pattern: p, meaningKo, koreanStructure: "", examples: [], quizzes: [], jlptLevel: 5,
});

describe("explainGrammarChoice", () => {
  const all = [pattern("a", "〜てもいい", "허가"), pattern("b", "〜てはいけない", "금지")];
  it("names the other pattern a conjugated choice belongs to", () => {
    const { container } = render(<>{explainGrammarChoice(all, all[0], "撮ってはいけません")}</>);
    expect(container.textContent).toBe("〜てはいけない · 금지");
  });
  it("says nothing when the choice is the card's own pattern or unknown", () => {
    expect(explainGrammarChoice(all, all[1], "撮ってはいけない")).toBeNull();
    expect(explainGrammarChoice(all, all[0], "食べながら")).toBeNull();
  });
  it("falls back to the particle when the choice is not a pattern", () => {
    const { container } = render(<>{explainGrammarChoice(all, all[0], "ので")}</>);
    expect(container.textContent).toMatch(/^ので ~\(이\)라서/);
  });
  it("explains a particle choice", () => {
    const { container } = render(<>{explainParticleChoice("を")}</>);
    expect(container.textContent).toMatch(/^を /);
  });
});
