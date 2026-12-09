"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useStore } from "./store";
import { weakCardIds } from "./weak";
import type { CardMode } from "./types";

/**
 * `?weak=1` on a quiz page → the frozen list of weak card ids (snapshot at
 * mount, so the deck doesn't shrink as answers land). Null = normal deck;
 * emptyWeak = ?weak=1 was asked but nothing is weak (show a notice).
 *
 * `?new=1` → 아직 한 번도 안 본 카드만 (진행 화면의 "새 카드" 링크). 같은 방식으로
 * 시작 시점에 고정한다. 다 봤으면 평소 덱으로 (알림 없음).
 */
export function useWeakIds(
  mode: CardMode,
  pool: readonly string[],
): readonly [ids: string[] | null, emptyWeak: boolean] {
  const params = useSearchParams();
  const on = params.get("weak") === "1";
  const fresh = !on && params.get("new") === "1";
  const [ids] = useState(() => {
    if (fresh) {
      const states = useStore.getState().learningStates;
      const unseen = pool.filter((id) => {
        const st = states[`${mode}:${id}`];
        return !st || st.lastReviewed === 0;
      });
      return unseen.length > 0 ? unseen : null;
    }
    if (!on) return null;
    const ids = weakCardIds(useStore.getState().learningStates, mode, new Set(pool));
    return ids.length > 0 ? ids : null;
  });
  return [ids, on && ids === null];
}
