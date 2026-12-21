"use client";

import { useMemo } from "react";
import { useStore } from "./store";
import { restingIds } from "./srs";
import type { CardMode } from "./types";

/**
 * 공부 덱에서 뺄 "쉬는 중인 익힌 카드"(box 5, 복습 날 전) — 판(epoch)이 바뀔 때만 다시 읽는다.
 * 판 도중에 「이미 알아요」/「알고있음」으로 box 5가 된 카드까지 바로 빼면 덱이 줄어
 * index가 밀리고(카드를 건너뜀) 되돌리기가 엉뚱한 카드로 간다. 다음 판부터 빠진다.
 */
export function useRestingIds(mode: CardMode, epoch: number): ReadonlySet<string> {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- epoch로만 다시 읽는다 (위 주석)
  return useMemo(() => restingIds(useStore.getState().learningStates, mode), [mode, epoch]);
}
