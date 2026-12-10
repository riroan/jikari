/**
 * 1달살기 출국일 — 이 기기에만 저장 (localStorage, 설정·준비 페이지에서 고른다).
 * 값은 <input type="date">의 "YYYY-MM-DD", 없으면 "".
 */
export const TRIP_DATE_KEY = "jikari-trip-date";
export const TRIP_DAYS = 30;

export const isTripDate = (raw: string): raw is string => raw === "" || /^\d{4}-\d{2}-\d{2}$/.test(raw);

/** 출국일까지 남은 날 (오늘 출국이면 0, 지났으면 음수). 날짜만 본다. */
export function daysUntil(date: string, now: number): number {
  const [y, m, d] = date.split("-").map(Number);
  const today = new Date(now);
  const a = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - a) / 86_400_000);
}

/** 홈·준비 페이지의 짧은 표시: D-108 / 출국일 / 오사카 3일째 / "" (끝남·미정). */
export function tripLabel(date: string, now: number): string {
  if (!date) return "";
  const n = daysUntil(date, now);
  if (n > 0) return `D-${n}`;
  if (n === 0) return "출국일";
  if (-n < TRIP_DAYS) return `현지 ${-n + 1}일째`;
  return "";
}
