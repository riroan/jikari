"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  CardMode,
  LearningState,
  PersistedState,
  QuizStat,
  QuizStatKey,
} from "./types";
import { DEFAULT_SETTINGS, SCHEMA_VERSION } from "./types";
import { normalizeDailyGoal } from "./daily-goal";
import {
  advance as srsAdvance,
  cardKey,
  getTodayQueue as srsGetTodayQueue,
  markKnown as srsMarkKnown,
  reviewAgain as srsReviewAgain,
  newLearningState,
  takeSlow,
  type AnswerMode,
  type TodayQueue,
} from "./srs";
import { incrementToday, currentStreak, toLocalDateKey } from "./heatmap";
import {
  DEFAULT_PROGRESSION,
  addReward,
  buyFreeze,
  buyItem,
  equipItem,
  consumeFreezes,
  earn,
  normalizeProgression,
  redeemReward,
  removeReward,
  setPalette,
  unlockPalette,
  type Progression,
} from "./progression";
import { ratingOf, updateRating, type RatingKey } from "./rating";
import type { EquipSlot } from "./cosmetics";
import { remoteStorage } from "./remote-storage";
import { recordMissAnswer } from "./misses";
import { appendReviewLog } from "./review-log";
import { collectExtras } from "./extras";

interface StoreActions {
  /**
   * Record a review result for a card. Creates state if new.
   * `answerMode` defaults to 'choice'. Pass 'typed' for active-recall attempts —
   * this softens the demotion on wrong answers (box-1 instead of box-1 reset).
   *
   * `difficulty` (see lib/rating.ts) weights the points earned. The adaptive
   * rating moves only when `ranked` names one — that is, only in 랭크전.
   * 연습·복습·오늘의 한 판은 난이도를 넘겨도 레이팅을 건드리지 않는다.
   */
  review: (
    mode: CardMode,
    cardId: string,
    correct: boolean,
    answerMode?: AnswerMode,
    difficulty?: number,
    /** 포인트 반복 적립 상한을 셀 키 (기본 = cardKey). 숫자 듣기처럼 SRS 카드 하나에 문제가 무한한 곳. */
    earnKey?: string,
    /** false = 오답 노트에 남기지 않고, 답변 기록에 공부로 적는다 (공부 카드의 "다시 학습"은 자가 판정이지 오답이 아니다). */
    logMiss?: boolean,
    /** 랭크전이면 움직일 레이팅. 난이도(difficulty)가 있어야 한다. */
    ranked?: RatingKey,
  ) => void;

  /**
   * 「이미 잘 알아요 · 다시 안 보기」 — box 5 + 180일 뒤로 (lib/srs markKnown).
   * 오늘 공부한 장수(히트맵·연속)에는 넣지만, 답이 아니므로 복습 로그·오답 노트·
   * 퀴즈 통계·레이팅·포인트는 건드리지 않는다. 되돌리기는 snapshotForUndo로 덮인다.
   */
  markKnown: (mode: CardMode, cardId: string) => void;

  /**
   * 「다시 보기」 — 쉬는 카드를 오늘 복습 차례로, 단계는 최대 3 (lib/srs reviewAgain).
   * 일정만 바꾼다: 히트맵·복습 로그·통계·포인트는 그대로. 상태가 없는 카드는 아무 일도 없다.
   */
  reviewAgain: (mode: CardMode, cardId: string) => void;

  /**
   * review()를 부르지 않는 연습(문장 만들기·음독)의 포인트 적립. SRS·히트맵은 그대로.
   * `key`는 반복 적립 방지용 (예: "build:s12").
   */
  earnPractice: (key: string, correct: boolean, typed: boolean, spoken?: boolean) => void;

  /**
   * 상점 — 살 수 없으면(잔액 부족 등) false. kind별 인자:
   * freeze / palette(id) / redeem(rewardId) / add(name, cost) / remove(rewardId) / use(paletteId, ""=기본)
   */
  shop: (
    action:
      | { kind: "freeze" }
      | { kind: "palette"; id: string }
      | { kind: "redeem"; id: string }
      | { kind: "add"; name: string; cost: number }
      | { kind: "remove"; id: string }
      | { kind: "use"; id: string }
      | { kind: "item"; id: string }
      | { kind: "equip"; slot: EquipSlot; id: string },
  ) => boolean;

  /** Increment the lifetime ◯/✕ tally for a page. */
  recordQuizResult: (key: QuizStatKey, correct: boolean) => void;

  /** Get today's queue for a specific mode. */
  getQueueForMode: (mode: CardMode, allCardIds: string[]) => TodayQueue;

  /** Get a single card's learning state (or undefined if never seen). */
  getState: (mode: CardMode, cardId: string) => LearningState | undefined;

  /** Get the Leitner box for a card, or 1 if never seen. */
  getBox: (mode: CardMode, cardId: string) => LearningState["box"];

  /** Update settings. */
  updateSettings: (partial: Partial<PersistedState["settings"]>) => void;

  /**
   * 공부 카드의 되돌리기: review() 직전 상태 조각을 떠 두었다가 그대로 되돌린다.
   * (오답 노트의 기기 로컬 기록은 되돌리지 않는다.)
   */
  snapshotForUndo: () => UndoSnapshot;
  restoreUndo: (snapshot: UndoSnapshot) => void;

  /** Set nextDue for many cards in ONE update (respace / undo). Nothing else changes. */
  setNextDues: (changes: Record<string, number>) => void;

  /** Replace entire state (used by import). */
  replaceAll: (next: PersistedState) => void;

  /** Reset to empty state. */
  reset: () => void;
}

export type UndoSnapshot = Pick<
  PersistedState,
  "learningStates" | "heatmap" | "lastActiveAt" | "currentStreak" | "progression" | "ratings"
>;

type Store = PersistedState & StoreActions;

const initialState: PersistedState = {
  schemaVersion: SCHEMA_VERSION,
  learningStates: {},
  heatmap: {},
  lastActiveAt: 0,
  currentStreak: 0,
  quizStats: {},
  ratings: {},
  progression: DEFAULT_PROGRESSION,
  settings: { ...DEFAULT_SETTINGS },
};

const progOf = (s: PersistedState): Progression => s.progression ?? DEFAULT_PROGRESSION;

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...initialState,

      review: (mode, cardId, correct, answerMode = "choice", difficulty, earnKey, logMiss = true, ranked) => {
        const now = Date.now();
        if (logMiss) recordMissAnswer(mode, cardId, correct, now);
        const key = cardKey(mode, cardId);
        const states = get().learningStates;
        const existing = states[key];
        const base = existing ?? newLearningState(mode, cardId, now);
        appendReviewLog({ k: key, t: now, ok: correct, m: answerMode === "choice" ? "c" : "t", b: base.box, ...(logMiss ? {} : { s: 1 as const }) });
        const next = srsAdvance(base, correct, now, answerMode, takeSlow());
        // 오늘 첫 답이면 그 전의 빈 날을 휴식권으로 메운 뒤 연속을 센다.
        let progression = consumeFreezes(progOf(get()), get().heatmap, now);
        const heatmap = incrementToday(get().heatmap, now);
        const streak = currentStreak(heatmap, now, progression.frozenDays);
        progression = earn(progression, {
          key: earnKey ?? key,
          correct,
          typed: answerMode !== "choice",
          spoken: answerMode === "spoken",
          difficulty,
          // 연속 정답 3회 뒤의 승급만 — 5단계에서 일부러 틀리고 다시 맞혀 +5를 반복하는 루프 차단.
          mastered: base.box < 5 && next.box === 5 && base.correctStreak >= 3,
          todayCount: heatmap[toLocalDateKey(now)] ?? 0,
          dailyGoal: get().settings.dailyGoal,
          streak,
          now,
        });
        const ratings = get().ratings;
        set({
          learningStates: { ...states, [key]: next },
          heatmap,
          lastActiveAt: now,
          currentStreak: streak,
          progression,
          ratings:
            ranked === undefined || difficulty === undefined
              ? ratings
              : { ...ratings, [ranked]: updateRating(ratingOf(ratings, ranked), difficulty, correct) },
        });
      },

      markKnown: (mode, cardId) => {
        const now = Date.now();
        const key = cardKey(mode, cardId);
        const states = get().learningStates;
        const next = srsMarkKnown(states[key] ?? newLearningState(mode, cardId, now), now);
        takeSlow(); // 판정 전 답 시간 플래그가 다음 review()로 새지 않게
        const progression = consumeFreezes(progOf(get()), get().heatmap, now);
        const heatmap = incrementToday(get().heatmap, now);
        set({
          learningStates: { ...states, [key]: next },
          heatmap,
          lastActiveAt: now,
          currentStreak: currentStreak(heatmap, now, progression.frozenDays),
          progression,
        });
      },

      reviewAgain: (mode, cardId) => {
        const key = cardKey(mode, cardId);
        const states = get().learningStates;
        const cur = states[key];
        if (!cur) return;
        set({ learningStates: { ...states, [key]: srsReviewAgain(cur, Date.now()) } });
      },

      earnPractice: (key, correct, typed, spoken = false) => {
        const now = Date.now();
        set({
          progression: earn(progOf(get()), {
            key,
            correct,
            typed,
            spoken,
            mastered: false,
            todayCount: 0, // 히트맵에 안 잡히는 연습이라 하루 목표·연속 보너스는 review() 몫
            dailyGoal: Infinity,
            streak: 0,
            now,
          }),
        });
      },

      shop: (a) => {
        const p = progOf(get());
        const now = Date.now();
        const next =
          a.kind === "freeze" ? buyFreeze(p, now)
          : a.kind === "palette" ? unlockPalette(p, a.id, now)
          : a.kind === "redeem" ? redeemReward(p, a.id, now)
          : a.kind === "add" ? addReward(p, a.name, a.cost, now)
          : a.kind === "remove" ? removeReward(p, a.id)
          : a.kind === "item" ? buyItem(p, a.id, now)
          : a.kind === "equip" ? equipItem(p, a.slot, a.id)
          : setPalette(p, a.id);
        if (!next) return false;
        set({ progression: next });
        return true;
      },

      recordQuizResult: (key, correct) => {
        const prev: QuizStat = get().quizStats[key] ?? { correct: 0, wrong: 0 };
        const next: QuizStat = correct
          ? { ...prev, correct: prev.correct + 1 }
          : { ...prev, wrong: prev.wrong + 1 };
        set({ quizStats: { ...get().quizStats, [key]: next } });
      },

      getQueueForMode: (mode, allCardIds) => {
        const states = get().learningStates;
        const now = Date.now();

        const modeStates: LearningState[] = allCardIds.map((cardId) => {
          const key = cardKey(mode, cardId);
          return states[key] ?? newLearningState(mode, cardId, now);
        });

        return srsGetTodayQueue(modeStates, now);
      },

      getState: (mode, cardId) => get().learningStates[cardKey(mode, cardId)],

      getBox: (mode, cardId) =>
        get().learningStates[cardKey(mode, cardId)]?.box ?? 1,

      updateSettings: (partial) =>
        set({ settings: { ...get().settings, ...partial } }),

      snapshotForUndo: () => {
        const s = get();
        return {
          learningStates: s.learningStates,
          heatmap: s.heatmap,
          lastActiveAt: s.lastActiveAt,
          currentStreak: s.currentStreak,
          progression: s.progression,
          ratings: s.ratings,
        };
      },

      restoreUndo: (snapshot) => set({ ...snapshot }),

      setNextDues: (changes) => {
        const states = { ...get().learningStates };
        for (const [k, nextDue] of Object.entries(changes)) {
          if (states[k]) states[k] = { ...states[k], nextDue };
        }
        set({ learningStates: states });
      },

      replaceAll: (next) => set({ ...next }),

      reset: () => set({ ...initialState }),
    }),
    {
      name: "jikari-state",
      storage: createJSONStorage(() => remoteStorage),
      version: SCHEMA_VERSION,
      /**
       * Skip automatic hydration — HydrationBoundary triggers `rehydrate()`
       * in a client-only `useEffect`, so SSR / static generation never hits
       * the remote API.
       */
      skipHydration: true,
      /**
       * Schema migration: pad missing settings fields with defaults.
       * v1 → v2: added settings.showFurigana (default true)
       * v2 → v3: removed settings.dailyNewLimit / dailyReviewLimit
       * v3 → v4: added settings.typingThresholdBox (default 4)
       * v4 → v5: added quizStats (lifetime ◯/✕ per page)
       * v5 → v6: added ratings (adaptive difficulty per CardMode)
       * v6 → v7: added progression (points / 級段 / rewards)
       */
      migrate: (persisted: unknown, _version: number) => {
        if (!persisted || typeof persisted !== "object") return initialState;
        const p = persisted as Partial<PersistedState> & { settings?: Partial<PersistedState["settings"]> };
        const prev: Partial<PersistedState["settings"]> = p.settings ?? {};
        return {
          ...initialState,
          ...p,
          schemaVersion: SCHEMA_VERSION,
          quizStats: p.quizStats ?? {},
          ratings: p.ratings ?? {},
          progression: normalizeProgression(p.progression),
          settings: {
            theme: prev.theme ?? DEFAULT_SETTINGS.theme,
            showFurigana: prev.showFurigana ?? DEFAULT_SETTINGS.showFurigana,
            typingThresholdBox:
              prev.typingThresholdBox ?? DEFAULT_SETTINGS.typingThresholdBox,
            dailyGoal: normalizeDailyGoal(prev.dailyGoal),
          },
        } as PersistedState;
      },
    }
  )
);

/** Export current store state as a backup JSON string. */
export function exportState(): string {
  const state = useStore.getState();
  const backup: PersistedState = {
    schemaVersion: state.schemaVersion,
    learningStates: state.learningStates,
    heatmap: state.heatmap,
    lastActiveAt: state.lastActiveAt,
    currentStreak: state.currentStreak,
    quizStats: state.quizStats,
    ratings: state.ratings,
    progression: state.progression,
    settings: state.settings,
  };
  return JSON.stringify({ ...backup, extras: collectExtras() }, null, 2);
}

