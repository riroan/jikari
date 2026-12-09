"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useCardsStore } from "@/lib/cards-store";
import { passageById, PASSAGES } from "@/lib/passages";
import { passagesByWord } from "@/lib/passage-words";
import type { VocabCard } from "@/lib/types";

/** 단어 카드 뒷면: 이 단어(활용된 꼴 포함)가 나오는 짧은 글. 외운 단어를 글 속에서 다시 만난다. */
export function WordInPassages({ card }: { card: VocabCard }) {
  const vocab = useCardsStore((s) => s.vocab);
  const passages = useMemo(
    () => (passagesByWord(PASSAGES, vocab).get(card.word) ?? []).slice(0, 2).flatMap((id) => passageById.get(id) ?? []),
    [card.word, vocab],
  );
  if (!passages.length) return null;
  return (
    <div data-answer className="flex flex-wrap items-baseline gap-x-3 text-caption" data-testid="word-in-passages">
      <span className="text-[color:var(--fg-faint)]">글에서 보기</span>
      {passages.map((p) => (
        <Link
          key={p.id}
          href={`/passages?id=${p.id}`}
          className="inline-flex min-h-[44px] items-center text-[color:var(--fg-soft)] underline decoration-[color:var(--line)] underline-offset-4"
        >
          {p.title}
        </Link>
      ))}
    </div>
  );
}
