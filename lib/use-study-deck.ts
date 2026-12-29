"use client";

import { useEffect, useMemo, useState } from "react";
import { useCardsStore } from "./cards-store";
import type { LevelSubject } from "./levels";
import { withoutResting } from "./srs";
import { loadStudyPos, resumeIndex, saveStudyPos, STUDY_POS_KEY, studyOrder } from "./study-order";
import type { JLPTLevel } from "./types";
import { useIsClient } from "./use-is-client";

/**
 * 마지막으로 본 카드로 돌아가고, 넘길 때마다 자리를 적어 둔다. deckKey가 바뀌면(탭·난이도) 그 덱의 자리로 옮긴다.
 * deckKey가 null이면 아무 일도 하지 않는다.
 */
export function useResume(
  deckKey: string | null,
  order: readonly string[],
  deck: readonly string[],
  index: number,
  setIndex: (i: number) => void,
): void {
  const mounted = useIsClient();
  const [loaded, setLoaded] = useState<string | null>(null);
  if (mounted && deckKey !== loaded && (deckKey === null || deck.length > 0)) {
    setLoaded(deckKey);
    if (deckKey !== null) setIndex(resumeIndex(order, deck, loadStudyPos()[deckKey]));
  }
  const current = deck.length > 0 ? deck[index % deck.length] : undefined;
  useEffect(() => {
    if (deckKey !== null && loaded === deckKey && current) saveStudyPos(deckKey, current);
  }, [deckKey, loaded, current]);
  // 열어 둔 사이 다른 기기에서 더 봤으면 그 카드로 (storage 이벤트는 내가 쓴 값에는 오지 않는다)
  useEffect(() => {
    if (deckKey === null) return;
    const follow = (e: StorageEvent) => {
      if (e.key !== STUDY_POS_KEY) return;
      const id = loadStudyPos()[deckKey];
      if (id && id !== current) setIndex(resumeIndex(order, deck, id));
    };
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, [deckKey, current, order, deck, setIndex]);
}

const NONE: ReadonlySet<string> = new Set();

/**
 * 공부 모드의 덱 (고정 순서 + 이어 보기). 공부 모드가 아니면 quizDeck을 그대로 돌려준다.
 * only: 약점·새 카드 덱처럼 일부만 볼 때의 id들. 약점 덱은 볼 때마다 내용이 바뀌므로 자리를 적지 않는다.
 */
export function useStudyDeck(o: {
  subject: LevelSubject;
  study: boolean;
  ids: readonly string[];
  level: JLPTLevel | null;
  /** 난이도 말고 다른 필터(품사·말투·탭) 이름 */
  filter?: string;
  only?: readonly string[] | null;
  weak?: boolean;
  resting?: ReadonlySet<string>;
  /** 학습 기록의 카드 id가 목록의 id와 다를 때 (문법의 `pattern:`, 활용의 `:te`) */
  cardIdOf?: (id: string) => string;
  quizDeck: readonly string[];
  index: number;
  setIndex: (i: number) => void;
}): readonly string[] {
  const { subject, study, ids, level, filter = "all", only = null, weak = false, resting = NONE, cardIdOf, quizDeck } = o;
  const cards = useCardsStore();
  const order = useMemo(() => (study ? studyOrder(subject, ids, cards) : []), [study, subject, ids, cards]);
  const deck = useMemo(() => {
    if (!study) return quizDeck;
    if (!only) {
      if (!cardIdOf || resting.size === 0) return withoutResting(order, resting);
      const kept = order.filter((id) => !resting.has(cardIdOf(id)));
      return kept.length > 0 ? kept : order;
    }
    const keep = new Set(only);
    return order.filter((id) => keep.has(id));
  }, [study, order, only, resting, cardIdOf, quizDeck]);
  useResume(study && !weak ? `${subject}|${filter}|${level ?? "all"}` : null, order, deck, o.index, o.setIndex);
  return deck;
}
