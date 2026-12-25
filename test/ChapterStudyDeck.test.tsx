import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ChapterStudyDeck } from "@/components/ChapterStudyDeck";
import { useCardsStore } from "@/lib/cards-store";
import type { VocabCard } from "@/lib/types";

const v = (word: string, reading: string, ko: string): VocabCard =>
  ({ id: word, word, reading, meanings: [], koreanMeanings: [ko], jlptLevel: 3, verbGroup: "not_verb", adjGroup: "not_adj" }) as VocabCard;

describe("ChapterStudyDeck", () => {
  const cards = [v("模様", "もよう", "무늬"), v("相談", "そうだん", "상담")];
  beforeEach(() => useCardsStore.setState({ vocab: cards, vocabByWord: new Map(cards.map((c) => [c.word, c])) } as never));
  it("낱개 공부와 같은 본문(뜻 주의 줄)을 보여 주고 넘긴다", () => {
    render(<ChapterStudyDeck members={cards.map((card) => ({ member: { chapterId: "c", mode: "vocab", cardId: card.id } as never, card }))} />);
    expect(screen.getByTestId("false-friend").textContent).toContain("形");
    fireEvent.click(screen.getByRole("button", { name: /다음/ }));
    expect(screen.queryByTestId("false-friend")).toBeNull();
    expect(screen.getByText("상담")).toBeTruthy();
  });
});
