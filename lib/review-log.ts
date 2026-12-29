/**
 * 답변 기록 로그. review() 한 번마다 한 줄 — 나중에 FSRS·HLR처럼 기록으로
 * 학습하는 스케줄러로 바꿀 때 개인 맞춤에 쓴다. 지금 일정 계산에는 쓰지 않는다.
 * 백업의 extras에 들어가 기기를 옮겨도 이어진다. 최근 REVIEW_LOG_CAP개만 남긴다.
 */
import { writeSynced } from "./synced-storage";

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
  /** 공부 카드의 자가 판정이면 1 (퀴즈 답이면 없음) */
  s?: 1;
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
    writeSynced(REVIEW_LOG_KEY, JSON.stringify(log.slice(-REVIEW_LOG_CAP)));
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

export interface AccuracyDay {
  /** 그날 답변 수 */
  n: number;
  /** 0–100, 답이 없던 날은 null */
  accuracy: number | null;
}

export interface ModeAccuracy {
  /** cardKey의 mode 부분 (`kanji`, `vocab`, …) */
  mode: string;
  n: number;
  accuracy: number;
}

export interface AccuracyTrend {
  /** 오래된 날 → 오늘 순서, 길이 = days. 마지막이 오늘. */
  days: AccuracyDay[];
  answers: number;
  accuracy: number;
  /** 첫 칸 날짜의 로컬 자정 (ms) */
  start: number;
  /** 과목별 (답변 많은 순, `minPerMode`개 미만은 뺀다) */
  modes: ModeAccuracy[];
  /** 답하기 전 1–2단계 카드 */
  young: { n: number; accuracy: number };
  /** 답하기 전 4–5단계 카드 (Anki의 mature retention) */
  mature: { n: number; accuracy: number };
}

const DAY_MS = 86_400_000;
const localMidnight = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/**
 * 최근 `days`일(오늘 포함, 로컬 날짜 기준) 정답률 추이. 하루 한 칸, 과목별·단계별로도 나눈다.
 * 기록이 `min`개 미만이면 null — 보여 줄 만큼 쌓이지 않음.
 */
export function accuracyTrend(
  log: readonly ReviewLogEntry[],
  now: number,
  { days = 30, min = 20, minPerMode = 5 } = {},
): AccuracyTrend | null {
  const d = new Date(now);
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (days - 1)).getTime();
  const tally = Array.from({ length: days }, () => ({ n: 0, ok: 0 }));
  const byMode = new Map<string, { n: number; ok: number }>();
  const young = { n: 0, ok: 0 };
  const mature = { n: 0, ok: 0 };
  let n = 0;
  let ok = 0;
  for (const e of log) {
    if (e.t < start || e.t > now) continue;
    // 로컬 자정끼리 빼서 반올림 — 서머타임으로 23/25시간인 날도 하루로 센다.
    const i = Math.round((localMidnight(e.t) - start) / DAY_MS);
    if (i < 0 || i >= days) continue;
    const hit = e.ok ? 1 : 0;
    tally[i].n++;
    tally[i].ok += hit;
    n++;
    ok += hit;
    const mode = e.k.slice(0, Math.max(0, e.k.indexOf(":"))) || e.k;
    const m = byMode.get(mode) ?? { n: 0, ok: 0 };
    m.n++;
    m.ok += hit;
    byMode.set(mode, m);
    const bucket = e.b <= 2 ? young : e.b >= 4 ? mature : null;
    if (bucket) {
      bucket.n++;
      bucket.ok += hit;
    }
  }
  if (n < min) return null;
  return {
    days: tally.map((d) => ({ n: d.n, accuracy: d.n ? pct(d.ok, d.n) : null })),
    answers: n,
    accuracy: pct(ok, n),
    start,
    modes: [...byMode]
      .filter(([, m]) => m.n >= minPerMode)
      .map(([mode, m]) => ({ mode, n: m.n, accuracy: pct(m.ok, m.n) }))
      .sort((a, b) => b.n - a.n || a.mode.localeCompare(b.mode)),
    young: { n: young.n, accuracy: pct(young.ok, young.n) },
    mature: { n: mature.n, accuracy: pct(mature.ok, mature.n) },
  };
}
