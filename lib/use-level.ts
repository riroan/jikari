"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { useCardsStore } from "./cards-store";
import { countLevels, idsOf, levelOf, type LevelCounts, type LevelSubject } from "./levels";
import type { JLPTLevel } from "./types";
import { useLocalPref } from "./use-local-pref";

/**
 * study = 공부, quiz = 연습(난이도를 고르고 레이팅은 그대로), rank = 랭크전(레이팅에 맞춰 나오고 레이팅이 움직인다).
 */
export type StudyMode = "study" | "quiz" | "rank";
export function useStudyMode(): StudyMode {
  const m = useSearchParams().get("mode");
  return m === "study" || m === "rank" ? m : "quiz";
}

/** 고른 난이도 (이 기기, 모든 과목 공통). "auto" = 고르지 않음. */
export const LEVEL_KEY = "jikari-level";
type LevelPref = "auto" | "5" | "4" | "3" | "2" | "1";
const isLevelPref = (r: string): r is LevelPref => /^(auto|[1-5])$/.test(r);

export function useLevelPref(key = LEVEL_KEY): [JLPTLevel | null, (lv: JLPTLevel | null) => void] {
  const [raw, set] = useLocalPref<LevelPref>(key, "auto", isLevelPref);
  return [
    raw === "auto" ? null : (Number(raw) as JLPTLevel),
    (lv) => set(lv === null ? "auto" : (String(lv) as LevelPref)),
  ];
}

/**
 * 지금 화면에 실제로 걸리는 난이도와 레벨별 카드 수.
 * 랭크전·약점 덱(?weak)·새 카드 덱(?new)에서는 고르지 않으므로 null + hidden.
 * 이 과목에 없는 레벨을 골라 두었으면(조사 N1 등) 고르지 않은 것으로 친다.
 */
export function useLevel(
  subject: LevelSubject,
  /** 탭으로 이미 좁힌 묶음이면 그 카드들만 센다 (기본: 과목 전체). */
  pool?: readonly string[],
): {
  level: JLPTLevel | null;
  counts: LevelCounts;
  setLevel: (lv: JLPTLevel | null) => void;
  hidden: boolean;
} {
  const params = useSearchParams();
  const hidden = params.get("mode") === "rank" || params.get("weak") === "1" || params.get("new") === "1";
  const [pref, setLevel] = useLevelPref();
  const cards = useCardsStore();
  const counts = useMemo(
    () => countLevels((pool ?? idsOf(subject, cards)).map((id) => levelOf(subject, id, cards))),
    [subject, pool, cards],
  );
  return { level: !hidden && pref && counts[pref] ? pref : null, counts, setLevel, hidden };
}

/** 고른 난이도의 카드만. 고르지 않았으면 그대로(같은 배열). */
export function useIdsAtLevel(
  subject: LevelSubject,
  ids: readonly string[],
  level: JLPTLevel | null,
): readonly string[] {
  const cards = useCardsStore();
  return useMemo(
    () => (level ? ids.filter((id) => levelOf(subject, id, cards) === level) : ids),
    [subject, ids, level, cards],
  );
}
