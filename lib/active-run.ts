"use client";

import { useSyncExternalStore } from "react";

/**
 * 지금 화면에서 진행 중인 퀴즈 판. useQuizRun이 등록하고 ModePageShell이
 * 읽어서 "3 / 10" (무한 판이면 "∞ N문제 · 그만하기")을 보여 준다 — 퀴즈 페이지 17곳에 각각 버튼을 달지
 * 않기 위한 작은 전역 칸이다. 화면에 판은 하나뿐이라 단일 슬롯이면 된다.
 */
export interface ActiveRun {
  count: number;
  /** 한 판 문제 수. null = 무한 판. */
  total: number | null;
  finish: () => void;
}

let active: ActiveRun | null = null;
const listeners = new Set<() => void>();

export function setActiveRun(next: ActiveRun | null): void {
  active = next;
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useActiveRun(): ActiveRun | null {
  return useSyncExternalStore(subscribe, () => active, () => null);
}

/** 지금 문제가 판 안 재학습(아까 틀린 문제를 다시 묻는 중)인지 — 머리에 작게 표시한다. */
let relearning = false;
const relearnListeners = new Set<() => void>();

export function setRelearning(next: boolean): void {
  if (relearning === next) return;
  relearning = next;
  for (const l of relearnListeners) l();
}

export function useRelearning(): boolean {
  return useSyncExternalStore(
    (cb) => {
      relearnListeners.add(cb);
      return () => relearnListeners.delete(cb);
    },
    () => relearning,
    () => false,
  );
}
