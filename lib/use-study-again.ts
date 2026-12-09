"use client";

import { useState } from "react";

/** "다시 학습"을 누른 카드를 몇 장 뒤에 다시 보여 줄 간격. */
export const STUDY_AGAIN_GAP = 3;

/**
 * 공부 모드의 판 안 재학습: "다시 학습"한 카드를 STUDY_AGAIN_GAP장 뒤에 한 번 더 보여 준다
 * (퀴즈의 lib/quiz-run 재학습과 같은 취지). 덱 순서는 건드리지 않고, 다시 볼 카드가
 * 차례가 되면 `dueId`로 끼워 넣는다 — 페이지는 `dueId ?? deck[index]`를 보여 주면 된다.
 */
export function useStudyAgain(gap = STUDY_AGAIN_GAP) {
  const [queue, setQueue] = useState<{ id: string; at: number }[]>([]);
  const [step, setStep] = useState(0);
  const due = queue.find((q) => q.at <= step) ?? null;
  return {
    dueId: due?.id ?? null,
    /**
     * 판정 직후 호출. 다시 보여 준 카드였으면 덱 위치를 넘기지 않고(끼워 넣었으니까),
     * 아니면 advance()로 다음 카드. 몰랐던 카드는 대기열에 넣는다 (다시 본 카드는 한 번만).
     */
    judged(id: string, known: boolean, advance: () => void) {
      const wasAgain = due !== null && due.id === id;
      const now = step + 1;
      setStep(now);
      setQueue((q) => {
        const rest = wasAgain ? q.filter((x) => x !== due) : q;
        return !known && !wasAgain && !rest.some((x) => x.id === id) ? [...rest, { id, at: now + gap }] : rest;
      });
      if (!wasAgain) advance();
    },
  };
}
