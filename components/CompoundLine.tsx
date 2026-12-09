"use client";

import { useMemo } from "react";
import { useCardsStore } from "@/lib/cards-store";
import { compoundParts } from "@/lib/compound-verbs";
import type { VocabCard } from "@/lib/types";

const jpSans = { fontFamily: "var(--font-jp-sans)" } as const;

/** 복합동사의 짜임 — 話し合う = 話す(말하다) + 合う(서로 ~하다). 뒷동사만 알면 처음 보는 말도 짐작된다. */
export function CompoundLine({ card }: { card: VocabCard }) {
  const vocab = useCardsStore((s) => s.vocab);
  const parts = useMemo(() => compoundParts(card, vocab), [card, vocab]);
  if (!parts) return null;
  return (
    <div data-answer className="text-[13px] text-[color:var(--fg-soft)] leading-relaxed">
      <span className="text-[color:var(--fg-faint)]">짜임 </span>
      <span lang="ja" style={jpSans}>{parts.head.word}</span> {parts.head.koreanMeanings[0]}
      {" + "}
      <span lang="ja" style={jpSans}>{parts.suffix}</span> {parts.gloss}
    </div>
  );
}
