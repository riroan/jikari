import type { VocabCard } from "./types";

/**
 * 단어 품사 필터. 카드에 이미 있는 verbGroup/adjGroup만으로 나눈다 (DB 변경 없음).
 * "명사·기타"는 동사도 형용사도 아닌 나머지 (명사·부사·대명사 등이 섞여 있다).
 */
export type VocabPos = "all" | "noun" | "verb" | "i_adj" | "na_adj";

export const VOCAB_POS: readonly VocabPos[] = ["all", "noun", "verb", "i_adj", "na_adj"];

export const VOCAB_POS_LABEL: Record<VocabPos, string> = {
  all: "전체",
  noun: "명사·기타",
  verb: "동사",
  i_adj: "い형용사",
  na_adj: "な형용사",
};

export const isVocabPos = (raw: string | null): raw is VocabPos =>
  raw !== null && (VOCAB_POS as readonly string[]).includes(raw);

export function matchesPos(card: Pick<VocabCard, "verbGroup" | "adjGroup">, pos: VocabPos): boolean {
  const verb = !!card.verbGroup && card.verbGroup !== "not_verb";
  switch (pos) {
    case "all":
      return true;
    case "verb":
      return verb;
    case "i_adj":
      return card.adjGroup === "i_adj";
    case "na_adj":
      return card.adjGroup === "na_adj";
    case "noun":
      return !verb && card.adjGroup !== "i_adj" && card.adjGroup !== "na_adj";
  }
}
