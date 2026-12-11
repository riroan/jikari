"use client";

import { useMemo } from "react";
import { useStore } from "./store";
import { useCardsStore } from "./cards-store";

/** 이 상자 이상인 한자 카드를 「아는 한자」로 본다 (후리가나 숨기기와 같은 기준). */
export const KNOWN_KANJI_BOX = 4;

/**
 * 같은 JLPT 레벨 안을 한 번 더 나눈다: 글에 든 한자를 이미 다 알면 반 띠쯤 쉽게 친다.
 * 아는 한자가 없으면 아무것도 안 바뀐다 — 앎은 쉽게 만들 뿐, 모르는 걸 어렵게 하진 않는다.
 * 한자가 없는 글(가나만)도 그대로.
 *
 * ponytail: 100은 눈대중 (한 띠 = 250). 레벨 경계를 넘지 않을 만큼만.
 */
export const KNOWN_KANJI_BONUS = 100;

const HAN = /\p{Script=Han}/u;

export function knownKanjiDifficulty(base: number, text: string, known: ReadonlySet<string>): number {
  if (known.size === 0) return base;
  const ks = [...text].filter((c) => c !== "々" && HAN.test(c));
  return ks.length > 0 && ks.every((c) => known.has(c)) ? base - KNOWN_KANJI_BONUS : base;
}

/**
 * 아는 한자 집합. 셀렉터는 문자열을 돌려줘서, 다른 카드에 답할 때마다 집합이 새로
 * 만들어져 덱이 다시 섞이는 일이 없다 — 한자 카드가 4단계를 넘나들 때만 바뀐다.
 */
export function useKnownKanji(): ReadonlySet<string> {
  const kanjiById = useCardsStore((s) => s.kanjiById);
  const key = useStore((s) => {
    let out = "";
    for (const card of kanjiById.values())
      if ((s.learningStates[`kanji:${card.id}`]?.box ?? 0) >= KNOWN_KANJI_BOX) out += card.kanji;
    return out;
  });
  return useMemo(() => new Set(key), [key]);
}
