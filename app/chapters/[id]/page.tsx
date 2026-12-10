"use client";

import { MixedScript } from "@/components/MixedScript";
import { Suspense, use, useMemo } from "react";
import { useIsClient, useClientNow } from "@/lib/use-is-client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChapterOverview } from "@/components/ChapterOverview";
import { ChapterStudyDeck } from "@/components/ChapterStudyDeck";
import { ChapterQuizDeck } from "@/components/ChapterQuizDeck";
import { ModePageShell } from "@/components/ModePageShell";
import { useStore } from "@/lib/store";
import { useCardsStore } from "@/lib/cards-store";
import { aggregateChapterMastery } from "@/lib/chapter-mastery";
import {
  getKanji,
  getVocab,
  getSentence,
  getGrammar,
  getExpression,
} from "@/lib/data";
import type {
  CardMode,
  ChapterMember,
  ExpressionCard,
  GrammarCard,
  KanjiCard,
  SentenceCard,
  VocabCard,
} from "@/lib/types";

type Mode = "overview" | "quiz" | "study";

export default function ChapterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <Suspense fallback={<Shell chapterId={id} />}>
      <ChapterDetailInner id={id} />
    </Suspense>
  );
}

function ChapterDetailInner({ id }: { id: string }) {
  const mounted = useIsClient();
  const now = useClientNow();

  const searchParams = useSearchParams();
  const m = searchParams.get("mode");
  const mode: Mode = m === "quiz" || m === "study" ? m : "overview";

  const chapters = useCardsStore((s) => s.chapters);
  const membersByChapter = useCardsStore((s) => s.membersByChapter);
  const grammarById = useCardsStore((s) => s.grammarById);
  const learningStates = useStore((s) => s.learningStates);

  const chapter = chapters.find((c) => c.id === id);
  const allMembers = membersByChapter.get(id) ?? [];

  // Filter to members whose card actually exists in cards-store (fail-soft).
  // grammarById is in deps so store updates re-trigger lookupCard's reads.
  const validMembers = useMemo(() => {
    const out: Array<{ member: ChapterMember; card: AnyCard }> = [];
    for (const m of allMembers) {
      const card = lookupCard(m);
      if (card) out.push({ member: m, card });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allMembers, grammarById]);

  // Per-mode due breakdown for the Overview's CARDS panel. Uses the same
  // grammar-key convention ChapterQuizCard does (pattern:/particle: prefix).
  const dueCountsByMode = useMemo<Record<CardMode, number>>(() => {
    const empty: Record<CardMode, number> = {
      kanji: 0,
      vocab: 0,
      sentence: 0,
      grammar: 0,
      conjugation: 0,
      adjective: 0,
      expression: 0,
      listening: 0,
    };
    if (!mounted || now === null) return empty;
    const counts = { ...empty };
    for (const { member } of validMembers) {
      let key: string;
      if (member.mode === "grammar") {
        const card = grammarById.get(member.cardId);
        const sub = card?.type === "pattern" ? "pattern" : "particle";
        key = `grammar:${sub}:${member.cardId}`;
      } else {
        key = `${member.mode}:${member.cardId}`;
      }
      const s = learningStates[key];
      if (s && s.lastReviewed > 0 && s.nextDue <= now) {
        counts[member.mode]++;
      }
    }
    return counts;
  }, [validMembers, learningStates, grammarById, mounted, now]);

  // Mastery summary — reuses the same aggregation as the home list.
  const mastery = useMemo(() => {
    const cardExists = (mode: CardMode, cardId: string) => {
      switch (mode) {
        case "kanji":
          return useCardsStore.getState().kanjiById.has(cardId);
        case "vocab":
          return useCardsStore.getState().vocabById.has(cardId);
        case "sentence":
          return useCardsStore.getState().sentenceById.has(cardId);
        case "grammar":
          return useCardsStore.getState().grammarById.has(cardId);
        case "expression":
          return useCardsStore.getState().expressionById.has(cardId);
        default:
          return false;
      }
    };
    const getBox = (mode: CardMode, cardId: string) =>
      useStore.getState().learningStates[`${mode}:${cardId}`]?.box ?? 1;
    const grammarLookup = (gid: string) => grammarById.get(gid);
    return aggregateChapterMastery(allMembers, cardExists, getBox, grammarLookup);
    // grammarById drives grammarLookup; learningStates drives getBox via getState().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allMembers, learningStates, grammarById]);

  if (!chapter) {
    return (
      <Shell chapterId={id}>
        <NotFound id={id} />
      </Shell>
    );
  }

  if (!mounted) {
    return <Shell chapterId={id} name={chapter.name} />;
  }

  if (mode === "quiz") {
    return (
      <Shell chapterId={id} name={chapter.name}>
        <ChapterQuizDeck chapterId={id} members={validMembers} />
      </Shell>
    );
  }

  if (mode === "study") {
    return (
      <Shell chapterId={id} name={chapter.name}>
        <ChapterStudyDeck members={validMembers} />
      </Shell>
    );
  }

  return (
    <Shell chapterId={id} name={chapter.name} large>
      <ChapterOverview
        chapter={chapter}
        members={validMembers}
        mastery={mastery}
        mounted={mounted}
        dueCountsByMode={dueCountsByMode}
      />
    </Shell>
  );
}

// ─── lookupCard ─────────────────────────────────────────────────────────────
type AnyCard = KanjiCard | VocabCard | SentenceCard | GrammarCard | ExpressionCard;

function lookupCard(m: ChapterMember): AnyCard | undefined {
  switch (m.mode) {
    case "kanji":
      return getKanji(m.cardId);
    case "vocab":
      return getVocab(m.cardId);
    case "sentence":
      return getSentence(m.cardId);
    case "grammar":
      return getGrammar(m.cardId);
    case "expression":
      return getExpression(m.cardId);
    default:
      return undefined;
  }
}

// Chapter pages return to /chapters (units list) instead of home, so we
// thread backHref/backLabel through the shared ModePageShell rather
// than carrying a private Shell here.
function Shell({
  chapterId,
  name,
  large = false,
  children,
}: {
  chapterId: string;
  /** 단원 이름은 길어서(「は vs が (주제 vs 주어)」) 헤더 대신 본문 첫 줄에 줄바꿈되게 둔다. */
  name?: string;
  large?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <ModePageShell title="単元" backHref="/chapters" backLabel="← UNITS">
      <h2
        className={
          large
            ? "-mt-2 mb-8 text-h2 leading-snug font-medium text-[color:var(--fg)] break-keep [text-wrap:pretty]"
            : "-mt-4 mb-4 text-caption text-[color:var(--fg-faint)] break-keep"
        }
      >
        <MixedScript text={name ?? chapterId} />
      </h2>
      {children}
    </ModePageShell>
  );
}

function NotFound({ id }: { id: string }) {
  return (
    <div className="flex flex-col gap-3 pt-4">
      <p className="text-meta text-[color:var(--fg)]">
        챕터를 찾을 수 없습니다: <code className="text-label">{id}</code>
      </p>
      <Link
        href="/chapters"
        className="inline-flex items-center min-h-[44px] text-caption text-[color:var(--fg-faint)] underline hover:text-[color:var(--fg)]"
      >
        ← 단원 목록으로
      </Link>
    </div>
  );
}
