import { writeSynced } from "./synced-storage";
import { SUBJECTS } from "./subjects";

/** 마지막으로 연 과목 화면(경로+쿼리) — 홈의 「이어서」. */
export const LAST_VISIT_KEY = "jikari-last-visit";

function subjectOf(href: string) {
  const path = href.split("?")[0];
  return SUBJECTS.find((s) => s.base === path) ?? null;
}

export const isLastVisit = (raw: string): raw is string => subjectOf(raw) !== null;

/** 과목 화면이면 기록한다. 그 밖(홈·설정·진행)은 무시. */
export function recordVisit(pathname: string, search: string): void {
  const href = pathname + search;
  if (!subjectOf(href)) return;
  try {
    writeSynced(LAST_VISIT_KEY, href);
  } catch {
    /* 저장 불가여도 그만 */
  }
}

/** 「동사활용 연습」처럼 홈에 띄울 이름. 기록이 없거나 알 수 없으면 null. */
export function describeVisit(href: string): string | null {
  const s = subjectOf(href);
  if (!s) return null;
  const mode = new URLSearchParams(href.split("?")[1] ?? "").get("mode");
  return `${s.ko} ${mode === "study" ? "공부" : mode === "rank" ? "랭크전" : "연습"}`;
}
