import { readdirSync, readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { VocabStudyBody } from "@/components/VocabStudyBody";
import { explainVocabChoice } from "@/components/explain-vocab-choice";
import { useCardsStore } from "@/lib/cards-store";
import { generateVocabChoices } from "@/lib/data";
import { FALSE_FRIEND_WORDS, falseFriendOf } from "@/lib/false-friends";
import type { VocabCard } from "@/lib/types";

const vocab = readdirSync("data/seeds")
  .filter((f) => f.startsWith("vocab-"))
  .flatMap((f) => JSON.parse(readFileSync(`data/seeds/${f}`, "utf8")) as VocabCard[]);
const card = (w: string) => vocab.find((v) => v.word === w)!;

describe("한국어와 뜻이 다른 한자어", () => {
  beforeAll(() => {
    useCardsStore.setState({ vocab, vocabByWord: new Map(vocab.map((v) => [v.word, v])) } as never);
  });
  it("모두 단어 카드에 있고, 틀린 뜻이 카드의 뜻과 겹치지 않는다", () => {
    for (const w of FALSE_FRIEND_WORDS) {
      expect(card(w), w).toBeDefined();
      const ko = falseFriendOf(w)!.ko;
      if (ko) expect(card(w).koreanMeanings, w).not.toContain(ko);
    }
  });
  it("뜻 고르기에 한자음 뜻을 오답으로 낸다", () => {
    for (let seed = 1; seed < 20; seed++) {
      const { correct, choices } = generateVocabChoices(card("工夫"), "recognition", seed);
      expect(correct).toBe("궁리");
      expect(choices).toContain("공부");
      expect(new Set(choices).size).toBe(4);
    }
  });
  it("고르면 왜 틀렸는지, 단어 뒷면에도 한 줄", () => {
    render(<div data-testid="why">{explainVocabChoice(vocab, card("工夫"), "recognition", "공부")}</div>);
    expect(screen.getByTestId("why").textContent).toContain("勉強");
    render(<VocabStudyBody card={card("模様")} />);
    expect(screen.getByTestId("false-friend").textContent).toContain("形");
  });
  it("보통 단어에는 없다", () => {
    expect(falseFriendOf("学校")).toBeNull();
    expect(falseFriendOf("constructor")).toBeNull();
  });
});
