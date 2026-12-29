"use client";

/** 오늘의 한 판 — 스토어·기기 기록을 읽어 lib/today의 순수 함수에 넘기는 쪽. */
import { writeSynced } from "./synced-storage";
import { useMemo, useSyncExternalStore } from "react";
import { useCardsStore } from "./cards-store";
import { hashSeed } from "./data";
import { shuffleIds } from "./deck";
import { aggregateDueByKey, totalDue } from "./due";
import { forecastDays } from "./forecast";
import { toLocalDateKey } from "./heatmap";
import { KNOWN_KANJI_BOX, knownKanjiDifficulty } from "./known-kanji";
import { mixStateKey } from "./mix-deck";
import { ORDERED_PASSAGES, loadScores } from "./passage-list";
import { PASSAGE_GRAMMAR } from "./passage-grammar";
import { wordsInText } from "./passage-words";
import { dictionaryFormOf, inflectionsOf } from "./inflect";
import { isPhrase, phraseInSentence } from "./phrase";
import { INITIAL_RATING, jlptDifficulty } from "./rating";
import { pickReview, reviewsKanji, type ReviewItem } from "./review-entries";
import { loadReviewLog, recentStats } from "./review-log";
import { useStore } from "./store";
import type { VocabCard } from "./types";
import {
  TODAY_KEY, bundleFor, fillBundles, freshAllowance, freshWords, leftCounts, parsePlan, pickPassage, pickPattern, todayLeft,
  type BundleSource, type FreshBundle, type TodayPlan, type WordInfo,
} from "./today";

/** 복습할 카드 수(설정에서 뺀 한자는 제외)와 오늘 넣을 새 카드 수. */
function numbers(now: number) {
  const { learningStates, settings } = useStore.getState();
  const cs = useCardsStore.getState();
  const byKey = aggregateDueByKey(learningStates, now, new Set(cs.sentenceIds), new Set(cs.particleIds));
  const due = totalDue(byKey) - (reviewsKanji() ? 0 : byKey.kanji ?? 0);
  const next = forecastDays(learningStates, now, 7).slice(1);
  return {
    due,
    ...freshAllowance({
      due,
      ahead: next.reduce((a, b) => a + b, 0) / next.length,
      goal: settings.dailyGoal,
      accuracy: recentStats(loadReviewLog(), now)?.accuracy ?? null,
    }),
  };
}

/** 이 단어를 묻는 문장을 찾을 빈칸들 — 원형과, 다른 단어와 겹치지 않는 활용형 (飲む → 飲んで·飲みました…). */
export function blanksOf(card: VocabCard, vocab: readonly VocabCard[]): string[] {
  const forms = inflectionsOf(card).map((i) => i.surface);
  return [card.word, ...new Set(forms.filter((f) => dictionaryFormOf(f, vocab)?.card.id === card.id))];
}

const bundleSource = (): BundleSource => {
  const { sentences, sentenceIds, kanjiById, vocab, vocabByWord } = useCardsStore.getState();
  const vocabSentences = new Set(sentenceIds);
  const byBlank = new Map<string, string[]>();
  for (const s of sentences) {
    if (!vocabSentences.has(s.id)) continue;
    const ids = byBlank.get(s.blank);
    if (ids) ids.push(s.id);
    else byBlank.set(s.blank, [s.id]);
  }
  const kanji = reviewsKanji(); // 한자 단독 카드를 복습에서 뺀 사람에게는 새 한자도 넣지 않는다
  return {
    sentencesOf: (w) => {
      const card = vocabByWord.get(w);
      if (!card) return byBlank.get(w) ?? [];
      // 연어·관용구(薬を飲む)는 빈칸이 그 일부라 문장에서 직접 찾는다
      if (isPhrase(w)) {
        const only = [card];
        const own = sentences.filter((s) => vocabSentences.has(s.id) && phraseInSentence(s.sentence, s.blank, only)).map((s) => s.id);
        if (own.length) return own;
      }
      return blanksOf(card, vocab).flatMap((b) => byBlank.get(b) ?? []);
    },
    kanjiOf: (c) => (kanji ? kanjiById.get(c)?.id : undefined),
  };
};

/** 아직 안 본 단어를 넣을 순서대로. */
function candidates(day: string, passageWords: ReadonlySet<string>): WordInfo[] {
  const { learningStates, ratings } = useStore.getState();
  const { vocab, kanjiById } = useCardsStore.getState();
  const known = new Set(
    [...kanjiById.values()]
      .filter((k) => (learningStates[`kanji:${k.id}`]?.box ?? 0) >= KNOWN_KANJI_BOX)
      .map((k) => k.kanji),
  );
  const words = vocab.map((v) => ({
    id: v.id,
    word: v.word,
    difficulty: knownKanjiDifficulty(jlptDifficulty(v), v.word, known),
    freq: v.freq,
  }));
  return freshWords(shuffleIds(words, hashSeed(day, 0)), learningStates, ratings.vocab ?? INITIAL_RATING, passageWords);
}

const wordsOfPassage = (id: string) => {
  const p = ORDERED_PASSAGES.find((x) => x.id === id);
  return p ? wordsInText(p.lines.map(([jp]) => jp).join(""), useCardsStore.getState().vocab, Infinity) : [];
};

const reviewKey = ({ mode, cardId }: ReviewItem): string => {
  if (mode === "conjugation" || mode === "adjective") return `${mode}:${cardId}`;
  const g = mode === "grammar" ? useCardsStore.getState().grammar.find((x) => x.id === cardId) : undefined;
  return mixStateKey(mode, cardId, g?.type === "pattern" ? "pattern" : "particle");
};

function createPlan(now: number): TodayPlan {
  const day = toLocalDateKey(now);
  const { learningStates, ratings } = useStore.getState();
  const { count, note } = numbers(now);
  const passage = pickPassage(
    ORDERED_PASSAGES, loadScores(), ratings.vocab ?? INITIAL_RATING, wordsOfPassage, learningStates,
  );
  const inPassage = new Set(passage ? wordsOfPassage(passage).map((w) => w.id) : []);
  const { grammar } = useCardsStore.getState();
  const patterns = grammar.flatMap((g) => (g.type === "pattern" ? [{ id: g.id, difficulty: jlptDifficulty(g) }] : []));
  const byId = new Map(patterns.map((p) => [p.id, p]));
  const pattern = pickPattern(
    shuffleIds(patterns, hashSeed(day, 1)).map((p) => byId.get(p.id)!),
    learningStates,
    ratings.grammar ?? INITIAL_RATING,
    new Set(passage ? PASSAGE_GRAMMAR[passage] : []),
    count,
  );
  const fresh = count > 0 ? fillBundles(candidates(day, inPassage), pattern ? count - 1 : count, learningStates, bundleSource()) : [];
  return {
    day,
    at: now,
    review: pickReview().map((r) => ({ ...r, key: reviewKey(r) })),
    fresh,
    pattern,
    passage,
    note,
    skipped: [],
  };
}

const readRaw = () => {
  try {
    return localStorage.getItem(TODAY_KEY);
  } catch {
    return null;
  }
};

export function savePlan(plan: TodayPlan): void {
  try {
    writeSynced(TODAY_KEY, JSON.stringify(plan));
  } catch {
    // 저장이 막혀도 이번 판은 그대로 이어진다
  }
}

/** 오늘 계획을 이어서, 없으면 새로 만들어 저장한다. */
export function openPlan(now: number): TodayPlan {
  const kept = parsePlan(readRaw(), toLocalDateKey(now));
  if (kept) return kept;
  const plan = createPlan(now);
  savePlan(plan);
  return plan;
}

/**
 * 「이미 잘 알아요」로 치운 단어 대신 넣을 다음 단어 — 아는 단어만 치우다 새로 배운 게 없이 끝나지 않게.
 */
export function replacementFor(plan: TodayPlan): FreshBundle | null {
  const inPlan = new Set(plan.fresh.map((b) => b.word));
  const inPassage = new Set(plan.passage ? wordsOfPassage(plan.passage).map((w) => w.id) : []);
  const next = candidates(plan.day, inPassage).find((w) => !inPlan.has(w.id));
  // 두 장까지만 — 치운 단어 한 장 자리에 세 장이 들어오지 않게
  const used = new Set(plan.fresh.flatMap((b) => (b.kanji ? [b.kanji] : [])));
  return next ? bundleFor(next, useStore.getState().learningStates, bundleSource(), 2, used) : null;
}

/** 「더 배우기」 한 번에 더하는 새 카드 수. */
export const MORE_CARDS = 6;

/** 오늘 몫을 마친 뒤 더 배우고 싶을 때 이어 붙일 새 카드. 남은 단어가 없으면 빈 배열. */
export function moreFresh(plan: TodayPlan): FreshBundle[] {
  const inPlan = new Set(plan.fresh.map((b) => b.word));
  const inPassage = new Set(plan.passage ? wordsOfPassage(plan.passage).map((w) => w.id) : []);
  const words = candidates(plan.day, inPassage).filter((w) => !inPlan.has(w.id));
  return fillBundles(words, MORE_CARDS, useStore.getState().learningStates, bundleSource());
}

export interface TodayGlance {
  /** 오늘 계획을 이미 열었는지 */
  started: boolean;
  left: { review: number; fresh: number; read: number };
  note: string;
}

const noSubscribe = () => () => {};

/** 홈의 버튼에 띄울 남은 양. 아직 안 열었으면 열었을 때의 양을 미리 센다. */
export function useTodayGlance(now: number | null): TodayGlance | null {
  const states = useStore((s) => s.learningStates);
  const goal = useStore((s) => s.settings.dailyGoal);
  const ready = useCardsStore((s) => s.ready);
  const raw = useSyncExternalStore(noSubscribe, readRaw, () => null);
  return useMemo(() => {
    if (now === null || !ready) return null;
    const read = loadScores();
    const plan = parsePlan(raw, toLocalDateKey(now));
    if (plan) return { started: true, left: leftCounts(todayLeft(plan, states, read, now)), note: plan.note };
    const { due, count, note } = numbers(now);
    return {
      started: false,
      left: {
        review: Math.min(due, goal),
        fresh: count,
        read: ORDERED_PASSAGES.some((p) => read[p.id] === undefined) ? 1 : 0,
      },
      note,
    };
  }, [now, ready, raw, states, goal]);
}
