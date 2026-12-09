"use client";

import { useMemo } from "react";
import { useIsClient } from "@/lib/use-is-client";
import { FuriganaProvider } from "./Furigana";
import { useStore } from "@/lib/store";
import { useCardsStore } from "@/lib/cards-store";
import { useLocalPref } from "@/lib/use-local-pref";
import { isOnOffPref } from "@/lib/use-quiz-run";
import { kanjiReadings, type KanjiReadings, type KnownKanji } from "@/lib/furigana-known";

/** 「아는 한자는 후리가나 숨기기」 (기기 로컬). */
export const FURIGANA_ADAPTIVE_KEY = "jikari-furigana-adaptive";
/** 이 상자 이상인 한자 카드를 「아는 한자」로 본다. */
export const KNOWN_KANJI_BOX = 4;

/**
 * Client boundary that reads showFurigana from the store and provides it
 * to all RubyText/Furigana descendants.
 *
 * Before mount, defaults to true (SSR-safe: beginner-friendly default).
 */
export function FuriganaBoundary({ children }: { children: React.ReactNode }) {
  const mounted = useIsClient();
  const show = useStore((s) => s.settings.showFurigana);
  const states = useStore((s) => s.learningStates);
  const kanjiById = useCardsStore((s) => s.kanjiById);
  const [adaptive] = useLocalPref<"on" | "off">(FURIGANA_ADAPTIVE_KEY, "off", isOnOffPref);
  const known = useMemo<KnownKanji | null>(() => {
    if (adaptive !== "on") return null;
    const knownSet = new Set<string>();
    const readings = new Map<string, KanjiReadings>();
    for (const card of kanjiById.values()) {
      readings.set(card.kanji, kanjiReadings(card));
      if ((states[`kanji:${card.id}`]?.box ?? 0) >= KNOWN_KANJI_BOX) knownSet.add(card.kanji);
    }
    return { known: knownSet, readings };
  }, [adaptive, states, kanjiById]);
  return (
    <FuriganaProvider show={mounted ? show : true} known={mounted ? known : null}>
      {children}
    </FuriganaProvider>
  );
}
