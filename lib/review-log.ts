/**
 * 답변 기록 로그 (기기 로컬). review() 한 번마다 한 줄 — 나중에 FSRS·HLR처럼 기록으로
 * 학습하는 스케줄러로 바꿀 때 개인 맞춤에 쓴다. 지금 일정 계산에는 쓰지 않는다.
 * 백업의 extras에 들어가 기기를 옮겨도 이어진다. 최근 REVIEW_LOG_CAP개만 남긴다.
 */
export const REVIEW_LOG_KEY = "jikari-review-log-v1";
export const REVIEW_LOG_CAP = 5000;

export interface ReviewLogEntry {
  /** cardKey (`mode:cardId`) */
  k: string;
  /** 답한 시각 (ms) */
  t: number;
  /** 맞힘 */
  ok: boolean;
  /** 입력 방식: c = 선택, t = 타이핑 */
  m: "c" | "t";
  /** 답하기 전 단계 (1–5) */
  b: number;
}

export function normalizeReviewLog(raw: unknown): ReviewLogEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (e): e is ReviewLogEntry =>
        !!e &&
        typeof e.k === "string" &&
        e.k.length <= 96 &&
        Number.isFinite(e.t) &&
        typeof e.ok === "boolean" &&
        (e.m === "c" || e.m === "t") &&
        Number.isInteger(e.b) &&
        e.b >= 1 &&
        e.b <= 5,
    )
    .slice(-REVIEW_LOG_CAP);
}

export function loadReviewLog(): ReviewLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return normalizeReviewLog(JSON.parse(window.localStorage.getItem(REVIEW_LOG_KEY) ?? "[]"));
  } catch {
    return [];
  }
}

export function saveReviewLog(log: readonly ReviewLogEntry[]): void {
  try {
    window.localStorage.setItem(REVIEW_LOG_KEY, JSON.stringify(log.slice(-REVIEW_LOG_CAP)));
  } catch {
    /* 저장 불가(용량·프라이빗 모드)여도 학습은 그대로 */
  }
}

export function appendReviewLog(entry: ReviewLogEntry): void {
  if (typeof window === "undefined") return;
  const log = loadReviewLog();
  log.push(entry);
  saveReviewLog(log);
}
