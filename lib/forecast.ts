import type { LearningState } from "./types";

export type Forecast = { today: number; tomorrow: number; week: number };

/**
 * 하루 단위 복습 예보: index 0 = 오늘(밀린 카드 포함), 1 = 내일 … n-1.
 * Buckets by local calendar day (midnight boundaries, DST-safe date math).
 * Never-reviewed cards are excluded (same rule as aggregateDueByKey).
 */
export function forecastDays(
  states: Record<string, LearningState>,
  now: number,
  days = 7,
): number[] {
  const d = new Date(now);
  const ends = Array.from({ length: days }, (_, i) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime(),
  );
  const out = new Array<number>(days).fill(0);
  for (const s of Object.values(states)) {
    if (s.lastReviewed === 0 || s.nextDue >= ends[days - 1]) continue;
    const i = ends.findIndex((end) => s.nextDue < end);
    out[i]++;
  }
  return out;
}

/**
 * 복습 예보 요약: `today` includes overdue, `week` is cumulative through the
 * end of day +6. Derived from forecastDays so the two can't drift.
 */
export function forecastDue(
  states: Record<string, LearningState>,
  now: number,
): Forecast {
  const days = forecastDays(states, now, 7);
  return { today: days[0], tomorrow: days[1], week: days.reduce((a, b) => a + b, 0) };
}
