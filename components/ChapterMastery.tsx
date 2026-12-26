"use client";

import { useMemo } from "react";
import Link from "next/link";
import { MixedScript } from "@/components/MixedScript";
import { useStore } from "@/lib/store";
import { useCardsStore } from "@/lib/cards-store";
import { aggregateChapterMastery } from "@/lib/chapter-mastery";
import { intensityBg, ratioToIntensity } from "@/lib/intensity";
import { useClientNow } from "@/lib/use-is-client";
import { averageLevel, levelOf } from "@/lib/levels";
import type { CardMode, JLPTLevel } from "@/lib/types";

/**
 * Home-page chapter mastery strip.
 *
 * Renders one row per chapter. Each row's color intensity reflects the
 * fraction of member cards at SRS box ≥ 4 ("mastered" per lib/srs.ts).
 *
 * Hierarchy: chapter name (Korean) → progress bar → "% / N" caption.
 * No card icons. No badges. No competing accents — `--accent-progress`
 * (sage in light, gold in dark) is the single signal channel.
 *
 * Empty state: render nothing if chapters is empty (DB not seeded yet).
 */
export type ChapterSort = "recommended" | "default" | "mastery-asc" | "due-desc";

/** 「추천 순서」에서 맨 위에 오는 단원 — 처음 온 사람이 수십 개 앞에서 막막하지 않게, 쉬운 생활 기초부터. */
export const STARTER_CHAPTERS = [
  "a17-daily-greetings",
  "a9-numbers-money",
  "e7-n5-numbers-time",
  "e29-pointing-asking",
  "a2-food",
  "a11-time-dates",
  "a8-action-verbs",
  "a6-adjectives",
  "b1-wa-ga",
  "c1-polite-want-request",
];

/** 단원의 난이도 = 들어 있는 카드 레벨의 평균. */
export function useChapterLevels(): ReadonlyMap<string, JLPTLevel> {
  const cards = useCardsStore();
  return useMemo(() => {
    const out = new Map<string, JLPTLevel>();
    for (const c of cards.chapters) {
      const lv = averageLevel(
        (cards.membersByChapter.get(c.id) ?? []).flatMap((m) =>
          m.mode === "listening" ? [] : (levelOf(m.mode, m.cardId, cards) ?? []),
        ),
      );
      if (lv) out.set(c.id, lv);
    }
    return out;
  }, [cards]);
}

export function ChapterMastery({
  mounted = true,
  sort = "default",
  level = null,
}: {
  mounted?: boolean;
  sort?: ChapterSort;
  /** 고른 난이도의 단원만 */
  level?: JLPTLevel | null;
}) {
  const chapters = useCardsStore((s) => s.chapters);
  const membersByChapter = useCardsStore((s) => s.membersByChapter);
  const kanjiById = useCardsStore((s) => s.kanjiById);
  const vocabById = useCardsStore((s) => s.vocabById);
  const sentenceById = useCardsStore((s) => s.sentenceById);
  const grammarById = useCardsStore((s) => s.grammarById);
  const expressionById = useCardsStore((s) => s.expressionById);
  const levels = useChapterLevels();
  const learningStates = useStore((s) => s.learningStates);
  const now = useClientNow();

  // Build the data view. Recomputes only when sources change (not on hover).
  const rows = useMemo(() => {
    if (chapters.length === 0) return [];

    const cardExists = (mode: CardMode, cardId: string): boolean => {
      switch (mode) {
        case "kanji":
          return kanjiById.has(cardId);
        case "vocab":
          return vocabById.has(cardId);
        case "sentence":
          return sentenceById.has(cardId);
        case "grammar":
          return grammarById.has(cardId);
        case "conjugation":
        case "adjective":
        case "listening":
          // Conjugation/adjective derive from vocab (verbs, adjectives).
          // chapter_members shouldn't reference these directly.
          return false;
        case "expression":
          return expressionById.has(cardId);
      }
    };

    const getBox = (mode: CardMode, cardId: string) => {
      const key = `${mode}:${cardId}`;
      return learningStates[key]?.box ?? 1;
    };

    const grammarLookup = (id: string) => grammarById.get(id);

    // For grammar members the SRS key is grammar:pattern:{id} or
    // grammar:particle:{id} per ChapterQuizCard. Mirror that here so the
    // due count picks the right rows out of learningStates.
    const stateKeyFor = (mode: CardMode, cardId: string): string => {
      if (mode !== "grammar") return `${mode}:${cardId}`;
      const card = grammarLookup(cardId);
      if (!card) return `grammar:${cardId}`;
      const sub = card.type === "pattern" ? "pattern" : "particle";
      return `grammar:${sub}:${card.id}`;
    };

    return chapters.map((chapter) => {
      const members = membersByChapter.get(chapter.id) ?? [];
      const summary = aggregateChapterMastery(
        members,
        cardExists,
        getBox,
        grammarLookup,
      );
      let dueCount = 0;
      if (now !== null) {
        for (const m of members) {
          if (!cardExists(m.mode, m.cardId)) continue;
          const s = learningStates[stateKeyFor(m.mode, m.cardId)];
          if (s && s.lastReviewed > 0 && s.nextDue <= now) dueCount++;
        }
      }
      return { chapter, summary, dueCount };
    });
  }, [
    chapters,
    membersByChapter,
    kanjiById,
    vocabById,
    sentenceById,
    grammarById,
    expressionById,
    learningStates,
    now,
  ]);

  // Sort is a *view* concern only — derive a copy so the underlying
  // `rows` reference stays stable and downstream memoization isn't busted.
  const sortedRows = useMemo(() => {
    const shown = level ? rows.filter((r) => levels.get(r.chapter.id) === level) : rows;
    if (sort === "default" || !mounted) return shown;
    const copy = [...shown];
    if (sort === "recommended") {
      const rank = (id: string) => {
        const i = STARTER_CHAPTERS.indexOf(id);
        return i < 0 ? STARTER_CHAPTERS.length : i;
      };
      copy.sort((a, b) => rank(a.chapter.id) - rank(b.chapter.id)); // 안정 정렬: 나머지는 기본 순서 그대로
    } else if (sort === "mastery-asc") {
      copy.sort((a, b) => a.summary.ratio - b.summary.ratio);
    } else if (sort === "due-desc") {
      copy.sort((a, b) => b.dueCount - a.dueCount);
    }
    return copy;
  }, [rows, sort, mounted, level, levels]);

  if (chapters.length === 0) return null;

  return (
    <section
      className="mb-12"
      aria-labelledby="chapters-label"
    >
      <div
        id="chapters-label"
        className="pb-2 text-xs text-[color:var(--fg-faint)] tracking-label font-medium"
      >
        UNITS
      </div>

      <ul className="border-t border-[color:var(--line)]">
        {sortedRows.map(({ chapter, summary, dueCount }) => {
          const percent = mounted ? Math.round(summary.ratio * 100) : 0;
          const intensity = mounted ? ratioToIntensity(summary.ratio) : 0;
          const memberCount = summary.validMembers;
          const showDue = mounted && dueCount > 0;
          // ≥ 95% counts as "달성" — leaves a small head-room so a single
          // demoted card mid-streak doesn't drop the chapter out of the
          // mastered category every other day.
          const mastered = mounted && memberCount > 0 && summary.ratio >= 0.95;

          return (
            <li key={chapter.id} className="border-b border-[color:var(--line)]">
              <Link
                href={`/chapters/${chapter.id}`}
                className="flex items-center py-2.5 gap-2 min-[380px]:gap-3 min-h-[44px] hover:bg-[color:var(--bg-deep)] transition-colors"
                aria-label={`${chapter.name} — ${
                  mastered ? "달성, " : ""
                }마스터리 ${percent}퍼센트, ${summary.masteredCount} / ${memberCount} 카드${
                  showDue ? `, 복습 ${dueCount}장 대기` : ""
                }`}
              >
                <span className="flex-1 flex items-baseline gap-2 min-w-0">
                  {/* 표시(達·복습 수)는 이름 안에 인라인으로 — 이름이 두 줄이 돼도 끝 단어 바로 뒤에 붙는다 */}
                  <span className="text-small text-[color:var(--fg)] min-w-0 break-keep [text-wrap:pretty]">
                    <MixedScript text={chapter.name} />
                    {mastered && !showDue && (
                      <span
                        className="ml-2 whitespace-nowrap text-tiny tracking-wide text-[color:var(--accent-progress-text)]"
                        aria-hidden="true"
                        style={{ fontFamily: "var(--font-jp-serif)" }}
                      >
                        達
                      </span>
                    )}
                    {showDue && (
                      <span
                        className="ml-2 whitespace-nowrap text-tiny tabular-nums tracking-wide text-[color:var(--accent-progress-text)] font-medium"
                        aria-hidden="true"
                      >
                        복습 {dueCount}
                      </span>
                    )}
                  </span>
                </span>

                {/*
                  Mastery bar — fixed width, fills proportionally. 좁은 폭(Safari 페이지
                  확대 ≈ 322px)에선 이름 칸이 82px까지 줄어 "자연·날씨·/계절"처럼 쪼개졌다.
                  막대는 비율만 보여주면 되니 거기서 폭을 내준다.
                */}
                <div
                  className="relative shrink-0 h-1.5 w-12 min-[380px]:w-20 rounded-full overflow-hidden"
                  style={{ background: intensityBg(0) }}
                  aria-hidden="true"
                >
                  <div
                    className="absolute inset-y-0 left-0 transition-[width] duration-300"
                    style={{
                      width: `${Math.max(0, Math.min(100, percent))}%`,
                      background: intensityBg(intensity),
                    }}
                  />
                </div>

                <span
                  className="shrink-0 text-caption text-[color:var(--fg-faint)] tabular-nums min-w-14 whitespace-nowrap text-right"
                  aria-hidden="true"
                >
                  {memberCount > 0 ? `${percent}% · ${memberCount}` : "—"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
