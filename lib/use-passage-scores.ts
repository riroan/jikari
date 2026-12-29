"use client";

import { useMemo, useSyncExternalStore } from "react";
import { loadScores, PASSAGES_KEY } from "./passage-list";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}
function snapshot(): string {
  try {
    return localStorage.getItem(PASSAGES_KEY) ?? "";
  } catch {
    return "";
  }
}

/** 읽은 글마다 맞힌 수. 다른 기기에서 읽은 것이 들어오면 다시 그린다. */
export function usePassageScores(): Record<string, number> {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- raw가 바뀔 때만 다시 읽는다
  return useMemo(() => loadScores(), [raw]);
}
