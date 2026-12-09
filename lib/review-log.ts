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

export interface RecentStats {
  answers: number;
  /** 0–100 */
  accuracy: number;
  choice: { n: number; accuracy: number };
  typed: { n: number; accuracy: number };
  /** 하루 평균 답변 수 (기록이 있는 범위 안에서) */
  perDay: number;
}

const pct = (ok: number, n: number) => (n ? Math.round((ok / n) * 100) : 0);

/** 최근 `days`일 기록 요약. 기록이 `min`개 미만이면 null (보여 줄 만큼 쌓이지 않음). */
export function recentStats(log: readonly ReviewLogEntry[], now: number, days = 7, min = 20): RecentStats | null {
  const from = now - days * 86_400_000;
  const xs = log.filter((e) => e.t >= from && e.t <= now);
  if (xs.length < min) return null;
  const ch = xs.filter((e) => e.m === "c");
  const ty = xs.filter((e) => e.m === "t");
  const okN = (a: readonly ReviewLogEntry[]) => a.filter((e) => e.ok).length;
  const spanDays = Math.max(1, Math.min(days, Math.ceil((now - Math.min(...xs.map((e) => e.t))) / 86_400_000)));
  return {
    answers: xs.length,
    accuracy: pct(okN(xs), xs.length),
    choice: { n: ch.length, accuracy: pct(okN(ch), ch.length) },
    typed: { n: ty.length, accuracy: pct(okN(ty), ty.length) },
    perDay: Math.round(xs.length / spanDays),
  };
}

/** 자주 틀리는 카드(Anki의 leech) 기준: 기록에서 틀린 횟수. */
export const LEECH_MISSES = 4;

/** 이 카드를 기록에서 몇 번 틀렸는지. */
export function missCountOf(log: readonly ReviewLogEntry[], cardKey: string): number {
  let n = 0;
  for (const e of log) if (e.k === cardKey && !e.ok) n++;
  return n;
}

export interface FormStat<F extends string> {
  form: F;
  n: number;
  accuracy: number;
}

/**
 * 활용·형용사에서 자주 틀리는 형: 기록 키 `mode:카드id:형`의 마지막 부분으로 모은다.
 * (동사의 기본 4형은 SRS가 `basic` 한 칸으로 묶어 형을 알 수 없어 빠진다.)
 * 최근 `days`일, `min`번 이상 답한 형 중 정답률이 `below`% 미만인 것을 낮은 순으로.
 */
export function weakForms<F extends string>(
  log: readonly ReviewLogEntry[],
  mode: string,
  forms: readonly F[],
  now: number,
  { days = 30, min = 5, below = 80, limit = 3 } = {},
): FormStat<F>[] {
  const from = now - days * 86_400_000;
  const tally = new Map<F, { n: number; ok: number }>();
  for (const e of log) {
    if (e.t < from || e.t > now || !e.k.startsWith(`${mode}:`)) continue;
    const form = forms.find((f) => f === e.k.slice(e.k.lastIndexOf(":") + 1));
    if (!form) continue;
    const t = tally.get(form) ?? { n: 0, ok: 0 };
    t.n++;
    if (e.ok) t.ok++;
    tally.set(form, t);
  }
  return [...tally]
    .filter(([, t]) => t.n >= min)
    .map(([form, t]) => ({ form, n: t.n, accuracy: pct(t.ok, t.n) }))
    .filter((s) => s.accuracy < below)
    .sort((a, b) => a.accuracy - b.accuracy || b.n - a.n)
    .slice(0, limit);
}
