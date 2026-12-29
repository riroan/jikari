"use client";

import { useMemo } from "react";
import { shuffleIds } from "./deck";
import { toLocalDateKey } from "./heatmap";
import { loadReviewLog, type ReviewLogEntry } from "./review-log";
import { isResting, parseCardKey } from "./srs";
import { useStore } from "./store";
import type { CardMode, LearningState } from "./types";

const same = (id: string) => id;
/** 활용·형용사 기록은 `단어id:형` — 어느 형이든 그 단어를 배운 것 */
export const wordOfForm = (cardId: string) => cardId.slice(0, cardId.lastIndexOf(":"));
/** 문법 기록은 `pattern:id` / `particle:id` */
export const grammarOfCard = (cardId: string) => cardId.slice(cardId.indexOf(":") + 1);

/**
 * 연습 덱을 배운 카드부터 줄 세운다:
 * 공부하고 아직 퀴즈로 안 푼 카드(최근에 공부한 날부터) → 전에 배운 카드 → 처음 보는 카드.
 * 묶음 안에서는 deck의 순서(단계·난이도 가중 섞기)를 따르고, 덱을 뽑을 때 빠진 배운 카드도 처음 보는 카드보다 앞에 넣는다.
 * 쉬는 카드(5단계, 복습 날 전)는 당기지 않는다.
 */
export function studiedFirst(o: {
  deck: readonly string[];
  /** 지금 고른 난이도·필터의 카드 전부 */
  ids: readonly string[];
  mode: CardMode;
  /** 기록의 카드 id → 덱의 id */
  idOf?: (cardId: string) => string;
  states: Readonly<Record<string, LearningState | undefined>>;
  log: readonly ReviewLogEntry[];
  seed: number;
  now?: number;
}): string[] {
  const { deck, ids, mode, idOf = same, states, log, seed, now = Date.now() } = o;
  const learned = new Set<string>();
  for (const s of Object.values(states))
    if (s && s.mode === mode && s.lastReviewed > 0 && !isResting(s, now)) learned.add(idOf(s.cardId));
  if (learned.size === 0) return [...deck];

  const last = new Map<string, ReviewLogEntry>();
  for (const e of log) {
    const k = parseCardKey(e.k);
    if (k.mode !== mode) continue;
    const id = idOf(k.cardId);
    if (e.t >= (last.get(id)?.t ?? 0)) last.set(id, e);
  }
  const studiedDay = (id: string) => {
    const e = last.get(id);
    return e?.s ? toLocalDateKey(e.t) : "";
  };

  const drawn = new Set(deck);
  const all = [...deck, ...shuffleIds(ids.filter((id) => learned.has(id) && !drawn.has(id)), seed)];
  const waiting = all.filter((id) => learned.has(id) && studiedDay(id));
  waiting.sort((a, b) => studiedDay(b).localeCompare(studiedDay(a))); // 안정 정렬: 같은 날은 섞인 순서 그대로
  return [
    ...waiting,
    ...all.filter((id) => learned.has(id) && !studiedDay(id)),
    ...all.filter((id) => !learned.has(id)),
  ];
}

/** 과목 화면의 연습 덱에 studiedFirst를 건다. on=false(공부·랭크전·약점 덱)면 덱 그대로. 덱이 바뀔 때만 기록을 다시 읽는다. */
export function useStudiedFirst(
  on: boolean,
  mode: CardMode,
  deck: readonly string[],
  ids: readonly string[],
  seed: number,
  idOf?: (cardId: string) => string,
): readonly string[] {
  return useMemo(
    () =>
      on
        ? studiedFirst({ deck, ids, mode, idOf, states: useStore.getState().learningStates, log: loadReviewLog(), seed })
        : deck,
    [on, mode, deck, ids, seed, idOf],
  );
}
