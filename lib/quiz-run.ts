/**
 * 퀴즈 한 판(run)의 순수 상태 전이. 판은 RUN_LENGTH문제마다, 또는 "틀린 것만
 * 다시" 큐를 다 풀면 끝난다. SRS는 건드리지 않는다 — 채점은 페이지가 review()로 하되,
 * 재시도("틀린 것만 다시") 중에는 review()/recordQuizResult()를 부르지 않는다
 * (오답으로 이미 box가 리셋됐고, 같은 자리 재시도 정답이 승급·히트맵에 잡히면 안 됨).
 */

export const RUN_LENGTH = 10;

export interface RunAnswer {
  id: string;
  correct: boolean;
  /** 판 안 재학습(틀린 카드를 몇 문제 뒤 다시 묻기)의 답. 요약 통계에는 넣지 않는다. */
  relearn?: boolean;
  /** 요약 화면에 보일 문제/정답 문자열 (페이지가 답할 때 채운다). */
  front: string;
  back: string;
  /** 요약에서 들려줄 일본어 (없으면 발음 버튼 없음). */
  speak?: string;
  /** 이 카드의 `mode:cardId` (lib/memos 키, QuizCard의 memoKey와 같다) — 있으면 요약에서 메모를 쓸 수 있다. */
  cardKey?: string;
}

export interface RunState {
  answers: RunAnswer[];
  /** "틀린 것만 다시" 중이면 다시 풀 카드 id 큐. */
  retry: string[] | null;
  pos: number;
  done: boolean;
  /**
   * 판 안 재학습 대기열: 틀린 카드를 `at`번째 답 이후에 한 번 더 묻는다 (연속 재학습,
   * Rawson & Dunlosky). 재시도처럼 review()는 부르지 않는다 — 페이지는 retryId/retrying만 본다.
   */
  relearn?: { id: string; at: number; tries: number }[];
}

export interface RunSummary {
  total: number;
  correct: number;
  /** 0-100 정수 */
  accuracy: number;
  bestStreak: number;
  /** id별 마지막 답이 오답인 것만, 처음 틀린 순서대로 */
  missed: RunAnswer[];
  /** 판 안 재학습으로 다시 물은 수와 그중 맞힌 수. */
  relearned?: number;
  relearnedCorrect?: number;
  /** 판 시작 시점 XP (useQuizRun이 채움) — 요약이 지금 XP와 비교한다. */
  xpStart?: number;
  /** 판 시작 시점 레이팅들 — 랭크전 요약이 지금과 비교한다. */
  ratingsStart?: Readonly<Record<string, number>>;
}

export const initialRun: RunState = {
  answers: [],
  retry: null,
  pos: 0,
  done: false,
};

/** 틀린 카드를 다시 물을 때까지의 간격(문제 수)과 한 카드를 다시 묻는 최대 횟수. */
export const RELEARN_GAP = 3;
export const RELEARN_MAX_TRIES = 1; // 한 번만 다시 — 다 틀려도 판이 두 배를 넘지 않게

/** 지금 물어야 할 재학습 카드 (판 끝이면 남은 것을 앞당긴다). */
function dueRelearn(s: RunState, length: number) {
  const q = s.relearn ?? [];
  if (q.length === 0) return null;
  const fresh = s.answers.filter((x) => !x.relearn).length;
  const head = q[0];
  return head.at <= s.answers.length || fresh >= length ? head : null;
}

/**
 * `relearn`을 켜면 틀린 카드를 RELEARN_GAP문제 뒤에 한 번 더 묻고,
 * 판의 길이는 새 문제 수로만 센다. 끄면 예전처럼 length문제에서 끝난다.
 */
export function recordAnswer(
  s: RunState,
  a: RunAnswer,
  length = RUN_LENGTH,
  relearn = false,
): RunState {
  if (s.done) return s;
  if (s.retry) {
    const answers = [...s.answers, a];
    const pos = s.pos + 1;
    return { ...s, answers, pos, done: pos >= s.retry.length };
  }
  if (!relearn) {
    const answers = [...s.answers, a];
    return { ...s, answers, done: answers.length >= length };
  }
  const due = dueRelearn(s, length);
  const isRelearn = !!due && due.id === a.id;
  const answers = [...s.answers, { ...a, relearn: isRelearn || undefined }];
  let queue = [...(s.relearn ?? [])];
  if (isRelearn) {
    queue.shift();
    if (!a.correct && due.tries + 1 < RELEARN_MAX_TRIES)
      queue.push({ id: a.id, at: answers.length + RELEARN_GAP, tries: due.tries + 1 });
  } else if (!a.correct && !queue.some((q) => q.id === a.id)) {
    queue.push({ id: a.id, at: answers.length + RELEARN_GAP, tries: 0 });
  }
  queue = queue.sort((x, y) => x.at - y.at);
  const fresh = answers.filter((x) => !x.relearn).length;
  return { ...s, answers, relearn: queue, done: fresh >= length && queue.length === 0 };
}

export function summarize(all: readonly RunAnswer[]): RunSummary {
  // 판 안 재학습 답은 통계에서 뺀다 (처음 답 기준 정답률, 틀린 목록은 "틀린 것만 다시"용).
  const answers = all.filter((a) => !a.relearn);
  const re = all.filter((a) => a.relearn);
  const last = new Map<string, RunAnswer>();
  let correct = 0;
  let streak = 0;
  let bestStreak = 0;
  for (const a of answers) {
    last.delete(a.id); // 재삽입해서 "마지막 답" 기준 순서를 유지
    last.set(a.id, a);
    if (a.correct) {
      correct++;
      bestStreak = Math.max(bestStreak, ++streak);
    } else streak = 0;
  }
  return {
    total: answers.length,
    correct,
    accuracy: answers.length ? Math.round((correct / answers.length) * 100) : 0,
    bestStreak,
    missed: [...last.values()].filter((a) => !a.correct),
    relearned: re.length,
    relearnedCorrect: re.filter((a) => a.correct).length,
  };
}

export function retryMissed(s: RunState): RunState {
  const ids = summarize(s.answers).missed.map((a) => a.id);
  return ids.length ? { answers: [], retry: ids, pos: 0, done: false } : s;
}

/** 무한 판을 여기서 끝내고 요약으로 (푼 문제가 없으면 그대로). */
export function finishRun(s: RunState): RunState {
  return s.answers.length > 0 && !s.done ? { ...s, done: true } : s;
}

/** 요약 화면에서 "계속" — 새 판 시작. */
export function nextRun(): RunState {
  return initialRun;
}

/**
 * 재시도·판 안 재학습 중이면 지금 풀 카드 id, 아니면 null (페이지가 평소 덱을 쓴다).
 * 페이지는 이때 review()를 부르지 않고 덱 위치도 넘기지 않는다.
 */
export function retryId(s: RunState, length = RUN_LENGTH): string | null {
  if (s.done) return null;
  if (s.retry) return s.retry[s.pos] ?? null;
  return dueRelearn(s, length)?.id ?? null;
}

/** 활용 결과처럼 던질 수 있는 정답 문자열 계산 — 요약 라벨용이라 실패하면 빈 문자열. */
export function answerOf(fn: () => string): string {
  try {
    return fn();
  } catch {
    return "";
  }
}
