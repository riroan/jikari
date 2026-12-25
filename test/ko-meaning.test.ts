import { readdirSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { generateVocabChoices } from "@/lib/data";
import { meaningKeys } from "@/lib/ko-meaning";
import { useCardsStore } from "@/lib/cards-store";
import type { VocabCard } from "@/lib/types";

const share = (a: string[], b: string[]) => {
  const k = new Set(meaningKeys(a));
  return meaningKeys(b).some((x) => k.has(x));
};

describe("사실상 같은 한국어 뜻", () => {
  it.each([
    ["화려함", "화려하다", true],
    ["확실히", "확실", true],
    ["아마", "어쩌면", true],
    ["분명함", "확실하다", true],
    ["정리하다", "정리되다", false],
    ["1시", "2시", false],
    ["함", "하다", false],
    ["무섭다", "맵다", false],
  ])("%s · %s → %s", (a, b, ok) => expect(share([a], [b])).toBe(ok));
});

describe("단어 퀴즈 보기", () => {
  const dir = "data/seeds";
  const vocab = readdirSync(dir)
    .filter((f) => f.startsWith("vocab-"))
    .flatMap((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")) as VocabCard[]);
  beforeAll(() => {
    useCardsStore.setState({ vocab, vocabByWord: new Map(vocab.map((v) => [v.word, v])) } as never);
  });
  it.each(["華やか", "たぶん", "確実", "練習", "すぐ"])("%s — 정답과 같은 뜻이 오답으로 나오지 않는다", (word) => {
    const card = vocab.find((v) => v.word === word)!;
    const near = new Set(meaningKeys(card.koreanMeanings));
    for (let seed = 1; seed <= 40; seed++) {
      const { correct, choices } = generateVocabChoices(card, "recognition", seed);
      expect(new Set(choices).size).toBe(4);
      for (const c of choices) if (c !== correct) expect(meaningKeys([c]).some((k) => near.has(k)), c).toBe(false);
    }
  });
});
