"use client";

import { useEffect, useState } from "react";
import {
  finishRun,
  initialRun,
  RUN_LENGTH,
  nextRun,
  recordAnswer,
  retryId,
  retryMissed,
  summarize,
  type RunSummary,
} from "./quiz-run";
import { useLocalPref } from "./use-local-pref";
import { useStore } from "./store";
import { setActiveRun, setRelearning } from "./active-run";

/** 설정의 "한 판 문제 수". endless면 판이 끝나지 않는다 (덱은 페이지가 순환). */
export const RUN_LENGTH_KEY = "jikari-run-length";
export type RunLengthPref = "10" | "endless";
export const isRunLengthPref = (raw: string): raw is RunLengthPref =>
  raw === "10" || raw === "endless";

/** 설정의 "틀린 문제 다시 묻기" (판 안 재학습). 기본 켜짐, 이 기기만. */
export const RELEARN_KEY = "jikari-relearn";
export const isOnOffPref = (raw: string): raw is "on" | "off" => raw === "on" || raw === "off";

/**
 * 페이지에서: `run.record(id, correct, front, back)` 후 `if (!run.retrying) advance()`.
 * 덱이 RUN_LENGTH보다 짧으면 덱 길이만큼만 한 판. 카드 선택은 `run.retryId ?? deck[...]`, 요약은 `run.summary`가 있으면 렌더.
 * allowEndless=false: 고정 덱(믹스)처럼 순환하지 않는 판은 무한 설정을 무시한다.
 */
export function useQuizRun(
  deckLength = RUN_LENGTH,
  maxLength = RUN_LENGTH,
  allowEndless = true,
  /** false = 머리에 "3 / 10"을 띄우지 않는다 (자체 진행 표시가 있는 믹스·단원 퀴즈). 무한 판의 "그만하기"는 그대로. */
  headerProgress = true,
) {
  const [pref] = useLocalPref(RUN_LENGTH_KEY, "10", isRunLengthPref);
  const [relearnPref] = useLocalPref(RELEARN_KEY, "on", isOnOffPref);
  const relearn = relearnPref === "on";
  const length =
    allowEndless && pref === "endless" ? Infinity : Math.min(maxLength, deckLength);
  const [s, setS] = useState(initialRun);
  // 판 시작 시점의 XP — 요약에서 "이번 판 +N XP"·승급 표시용.
  const xpNow = () => useStore.getState().progression?.xp ?? 0;
  const [xpStart, setXpStart] = useState(xpNow);
  const [ratingsStart, setRatingsStart] = useState(() => useStore.getState().ratings);
  const summary: RunSummary | null = s.done ? { ...summarize(s.answers), xpStart, ratingsStart } : null;
  const endless = length === Infinity;
  // 화면 머리(ModePageShell)에 진행을 띄운다: "3 / 10", 무한 판은 끝이 없으니 "그만하기"까지.
  const count = s.answers.filter((x) => !x.relearn).length;
  const live = length > 0 && !s.done && s.retry === null && (endless || headerProgress);
  // (판 안 재학습 중에도 무한 판은 이어진다)
  // 판 안 재학습 문제(재시도 큐가 아니라 "아까 틀린 문제")면 머리에 표시한다.
  const relearnNow = s.retry === null && retryId(s, length) !== null;
  useEffect(() => {
    setRelearning(relearnNow);
    return () => setRelearning(false);
  }, [relearnNow]);
  useEffect(() => {
    if (!live) return;
    setActiveRun({ count, total: endless ? null : length, finish: () => setS(finishRun) });
    return () => setActiveRun(null);
  }, [live, count, endless, length]);
  return {
    summary,
    retryId: retryId(s, length),
    retrying: retryId(s, length) !== null,
    record: (id: string, correct: boolean, front: string, back: string, speak?: string, cardKey?: string) =>
      setS((p) =>
        recordAnswer(p, { id, correct, front, back, ...(speak ? { speak } : {}), ...(cardKey ? { cardKey } : {}) }, length, relearn),
      ),
    retryMissed: () => setS(retryMissed),
    /** 무한 판을 끝내고 요약으로. */
    finish: () => setS(finishRun),
    endless,
    next: () => {
      setXpStart(xpNow());
      setRatingsStart(useStore.getState().ratings);
      setS(nextRun());
    },
  };
}
