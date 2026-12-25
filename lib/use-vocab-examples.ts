import { useMemo } from "react";
import { useCardsStore } from "./cards-store";
import { findExamples, findExtraExample, getExampleIndex, type Example } from "./examples";
import { PASSAGES } from "./passages";
import type { VocabCard } from "./types";

/** 단어 카드의 예문 — 문장·표현에서 찾고, 없으면 문법 예문과 짧은 글에서 하나. */
export function useVocabExamples(card: VocabCard | undefined): Example[] {
  const sentences = useCardsStore((s) => s.sentences);
  const expressions = useCardsStore((s) => s.expressions);
  const grammar = useCardsStore((s) => s.grammar);
  return useMemo(() => {
    if (!card) return [];
    const own = findExamples(card, getExampleIndex(sentences, expressions));
    return own.length ? own : findExtraExample(card, grammar, PASSAGES);
  }, [card, sentences, expressions, grammar]);
}
