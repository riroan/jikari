import type { useCardsStore } from "./cards-store";
import { expressionLevel } from "./expression-levels";
import { isPhrase } from "./phrase";
import type { JLPTLevel, VocabCard } from "./types";

/** 난이도 고르기(연습)와 랭크전이 함께 쓰는 과목별 레벨 조회. */
export const LEVELS = [5, 4, 3, 2, 1] as const;

export type LevelSubject =
  | "kanji" | "vocab" | "sentence" | "particle" | "conjugation" | "adjective" | "grammar" | "expression";

type Cards = Pick<
  ReturnType<typeof useCardsStore.getState>,
  | "kanjiIds" | "kanjiById" | "vocab" | "vocabIds" | "vocabById" | "sentenceIds" | "sentenceById" | "particleIds"
  | "grammar" | "grammarById" | "expressionIds"
>;

export const isVerb = (v: VocabCard) =>
  (v.verbGroup === "godan" || v.verbGroup === "ichidan" || v.verbGroup === "irregular") && !isPhrase(v.word);
export const isAdj = (v: VocabCard) => (v.adjGroup === "i_adj" || v.adjGroup === "na_adj") && !isPhrase(v.word);

export function levelOf(subject: LevelSubject, id: string, cs: Cards): JLPTLevel | undefined {
  switch (subject) {
    case "kanji":
      return cs.kanjiById.get(id)?.jlptLevel;
    case "vocab":
    case "conjugation":
    case "adjective":
      return cs.vocabById.get(id)?.jlptLevel;
    case "sentence":
    case "particle":
      return cs.sentenceById.get(id)?.jlptLevel;
    case "grammar":
      return cs.grammarById.get(id)?.jlptLevel;
    case "expression":
      return expressionLevel(id);
  }
}

export function idsOf(subject: LevelSubject, cs: Cards): readonly string[] {
  switch (subject) {
    case "kanji": return cs.kanjiIds;
    case "vocab": return cs.vocabIds;
    case "sentence": return cs.sentenceIds;
    case "particle": return cs.particleIds;
    case "expression": return cs.expressionIds;
    case "grammar": return cs.grammar.map((g) => g.id);
    case "conjugation": return cs.vocab.filter(isVerb).map((v) => v.id);
    case "adjective": return cs.vocab.filter(isAdj).map((v) => v.id);
  }
}

export type LevelCounts = Partial<Record<JLPTLevel, number>>;

export function countLevels(levels: Iterable<JLPTLevel | undefined>): LevelCounts {
  const out: LevelCounts = {};
  for (const lv of levels) if (lv) out[lv] = (out[lv] ?? 0) + 1;
  return out;
}

/** 난이도가 섞인 묶음(단원)의 대표 레벨 = 평균을 반올림한 것. 비었으면 undefined. */
export function averageLevel(levels: readonly JLPTLevel[]): JLPTLevel | undefined {
  if (levels.length === 0) return undefined;
  return Math.round(levels.reduce((a, b) => a + b, 0) / levels.length) as JLPTLevel;
}
