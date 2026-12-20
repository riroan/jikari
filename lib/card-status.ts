/**
 * 검색 결과(카드 브라우저)의 한 줄 상태 — 「3단계 · 다음 복습 내일 · 틀림 2」.
 *
 * 순수 함수만 둔다. 복습 기록은 페이지가 한 번 읽어 {@link missCounts}로 센 Map을 넘긴다
 * (줄마다 localStorage를 다시 읽지 않게).
 */
import { isResting } from "./srs";
import type { ReviewLogEntry } from "./review-log";
import type { LearningState } from "./types";

const localMidnight = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** 복습 기록 한 번 훑어 cardKey → 틀린 횟수. */
export function missCounts(log: readonly ReviewLogEntry[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of log) if (!e.ok) out.set(e.k, (out.get(e.k) ?? 0) + 1);
  return out;
}

/**
 * 다음 복습 날 — 로컬 달력 기준. 이미 지났으면 「오늘」, 하루 뒤 「내일」, 30일 안은 「n일 뒤」,
 * 그보다 멀면 「6월 18일」 (해가 바뀌면 「2027년 6월 18일」).
 */
export function formatDue(nextDue: number, now: number): string {
  // 자정끼리 빼서 반올림 — 서머타임으로 23/25시간인 날도 하루로 센다.
  const days = Math.round((localMidnight(nextDue) - localMidnight(now)) / 86_400_000);
  if (days <= 0) return "오늘";
  if (days === 1) return "내일";
  if (days <= 30) return `${days}일 뒤`;
  const d = new Date(nextDue);
  const md = `${d.getMonth() + 1}월 ${d.getDate()}일`;
  return d.getFullYear() === new Date(now).getFullYear() ? md : `${d.getFullYear()}년 ${md}`;
}

/** 상태 줄 조각들 (화면에서 「 · 」로 잇는다). 본 적 없는 카드는 「새 카드」 하나. */
export function cardStatusParts(state: LearningState | undefined, now: number, misses = 0): string[] {
  const parts: string[] = [];
  if (!state || state.lastReviewed === 0) parts.push("새 카드");
  else {
    parts.push(`${state.box}단계`);
    if (isResting(state, now)) parts.push("쉬는 중");
    parts.push(`다음 복습 ${formatDue(state.nextDue, now)}`);
  }
  if (misses > 0) parts.push(`틀림 ${misses}`);
  return parts;
}
