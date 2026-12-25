"use client";

import { Suspense, useMemo, useState } from "react";
import { explainGrammarChoice } from "@/components/explain-grammar-choice";
import { GrammarQuizBack } from "@/components/GrammarQuizBack";
import { useIsClient } from "@/lib/use-is-client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ModePageShell } from "@/components/ModePageShell";
import { QuizCard } from "@/components/QuizCard";
import { StudyCard } from "@/components/StudyCard";
import { GrammarStudyBody } from "@/components/GrammarStudyBody";
import { RubyText } from "@/components/Furigana";
import { useStore } from "@/lib/store";
import { SessionSummary } from "@/components/SessionSummary";
import { useQuizRun } from "@/lib/use-quiz-run";
import {
  generateGrammarQuizChoices,
  getGrammar,
} from "@/lib/data";
import { useCardsStore } from "@/lib/cards-store";
import { shuffleIds, weightedShuffleIds } from "@/lib/deck";
import { INITIAL_RATING, jlptDifficulty, quantizeRating } from "@/lib/rating";
import type {
  GrammarCard,
  GrammarPatternQuiz,
  ParticleContrastQuiz,
} from "@/lib/types";

type StudyMode = "study" | "quiz";
type GrammarTab = "pattern" | "particle" | "casual";

export default function GrammarPage() {
  return (
    <Suspense fallback={<Shell />}>
      <GrammarPageInner />
    </Suspense>
  );
}

function GrammarPageInner() {
  const mounted = useIsClient();

  const searchParams = useSearchParams();
  const mode: StudyMode = searchParams.get("mode") === "study" ? "study" : "quiz";
  const tabParam = searchParams.get("tab");
  const tab: GrammarTab = tabParam === "particle" || tabParam === "casual" ? tabParam : "pattern";

  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const getBox = useStore((s) => s.getBox);
  const patternIds = useCardsStore((s) => s.grammarPatternIds);
  const particleIds = useCardsStore((s) => s.grammarParticleContrastIds);
  const casualIds = useCardsStore((s) => s.grammarCasualIds);
  const ids = tab === "particle" ? particleIds : tab === "casual" ? casualIds : patternIds;

  const [epoch, setEpoch] = useState(0);
  const [index, setIndex] = useState(0);
  // Study-mode jump from a ConfusableNote row; cleared on any navigation.
  const [jumpId, setJumpId] = useState<string | null>(null);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));

  // Reset index/epoch when tab switches via the React-blessed
  // "store info from previous renders" pattern (setState in render
  // guarded by a snapshot check). Avoids the cascading-render trap of
  // doing the reset inside a useEffect.
  const [tabSnapshot, setTabSnapshot] = useState(tab);
  if (tab !== tabSnapshot) {
    setTabSnapshot(tab);
    setIndex(0);
    setEpoch(0);
    setJumpId(null);
  }

  // 회화체도 문형 카드라 SRS 키는 grammar:pattern:{id}.
  const boxPrefix = tab === "particle" ? "particle" : "pattern";
  const grammarById = useCardsStore((s) => s.grammarById);
  const rating = useStore((s) => s.ratings.grammar ?? INITIAL_RATING);
  const ratingTier = quantizeRating(rating);
  const deck = useMemo(
    () =>
      mode === "study"
        ? shuffleIds(ids, seed + epoch * 7919)
        : weightedShuffleIds(
            ids,
            (id) => getBox("grammar", `${boxPrefix}:${id}`),
            seed + epoch * 7919,
            {
              difficultyOf: (id) => jlptDifficulty(grammarById.get(id)),
              rating: ratingTier,
            },
          ),
    // ratingTier, not rating: re-sample once the rating has actually moved.
    [mode, seed, epoch, ids, getBox, boxPrefix, grammarById, ratingTier],
  );

  const run = useQuizRun(deck.length, undefined, undefined, mode !== "study");

  const advance = () => {
    setJumpId(null);
    setIndex((i) => {
      const next = i + 1;
      if (next >= deck.length) {
        setEpoch((e) => e + 1);
        return 0;
      }
      return next;
    });
  };

  const retreat = () => {
    setJumpId(null);
    setIndex((i) => {
      if (i === 0) {
        setEpoch((e) => Math.max(0, e - 1));
        return deck.length - 1;
      }
      return i - 1;
    });
  };

  // index % length: the deck is re-sampled when the rating tier moves, so it
  // can shrink under a mid-deck index. Wrap instead of falling off the end.
  if (run.summary)
    return (
      <Shell tab={tab}>
        <SessionSummary
          summary={run.summary}
          onRetry={run.retryMissed}
          onNext={run.next}
        />
      </Shell>
    );
  const cardId = run.retryId ?? jumpId ?? deck[index % deck.length];
  const card = cardId ? getGrammar(cardId) : undefined;

  if (!mounted) {
    return <Shell tab={tab} />;
  }

  if (!card) {
    return (
      <Shell tab={tab}>
        <EmptyState />
      </Shell>
    );
  }

  return (
    <Shell tab={tab}>
      {mode === "study" ? (
        <StudyCard
          body={<GrammarStudyBody card={card} onJump={(id) => grammarById.has(id) && setJumpId(id)} />}
          speak={card.examples[0]?.jp}
          hideable
          position={index + 1}
          total={deck.length}
          onPrev={retreat}
          onNext={advance}
        />
      ) : (
        <GrammarQuiz
          card={card}
          seed={seed + index + epoch * 977}
          onResolved={(wasCorrect) => {
            // SRS key: grammar:pattern:{id} / grammar:particle:{id} per eng review
            const subtypedId =
              card.type === "pattern" ? `pattern:${card.id}` : `particle:${card.id}`;
            if (!run.retrying) {
              review(
                "grammar",
                subtypedId,
                wasCorrect,
                "choice",
                jlptDifficulty(card),
              );
              recordQuizResult("grammar", wasCorrect);
            }
            run.record(card.id, wasCorrect, card.type === "pattern" ? card.pattern : card.particles.join("・"), card.type === "pattern" ? card.koreanStructure : card.rule, undefined, `grammar:${card.type === "pattern" ? "pattern" : "particle"}:${card.id}`);
            if (!run.retrying) advance();
          }}
        />
      )}
    </Shell>
  );
}

function Shell({
  tab = "pattern",
  children,
}: {
  tab?: GrammarTab;
  children?: React.ReactNode;
}) {
  return (
    <ModePageShell
      statKey="grammar"
      dueKey="grammar"
      title="文法"
      afterHeader={<TabBar active={tab} />}
    >
      {children}
    </ModePageShell>
  );
}

function TabBar({ active }: { active: GrammarTab }) {
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") === "study" ? "study" : "quiz";
  const modeParam = mode === "study" ? "&mode=study" : "";

  return (
    <div role="tablist" className="flex gap-5 mb-8 border-b border-[color:var(--line)]">
      <TabLink
        href={`/grammar?tab=pattern${modeParam}`}
        label={<>문형 <span className="ml-1 text-caption text-[color:var(--fg-faint)]" style={{ fontFamily: "var(--font-jp-sans)" }}>文型</span></>}
        active={active === "pattern"}
      />
      <TabLink
        href={`/grammar?tab=particle${modeParam}`}
        label={<>조사 <span className="ml-1 text-caption text-[color:var(--fg-faint)]" style={{ fontFamily: "var(--font-jp-sans)" }}>助詞</span></>}
        active={active === "particle"}
      />
      <TabLink
        href={`/grammar?tab=casual${modeParam}`}
        label={<>회화체 <span className="ml-1 text-caption text-[color:var(--fg-faint)]" style={{ fontFamily: "var(--font-jp-sans)" }}>話し言葉</span></>}
        active={active === "casual"}
      />
    </div>
  );
}

function TabLink({
  href,
  label,
  active,
}: {
  href: string;
  label: React.ReactNode;
  active: boolean;
}) {
  return (
    <Link
      role="tab"
      aria-selected={active}
      href={href}
      className={`inline-flex items-center min-h-[44px] py-2 -mb-px border-b-2 text-small transition-colors tracking-wide ${
        active
          ? "text-[color:var(--fg)] border-[color:var(--accent-korean)]"
          : "text-[color:var(--fg-faint)] border-transparent hover:text-[color:var(--fg-soft)]"
      }`}
    >
      {label}
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-start gap-3 pt-16">
      <div
        className="text-h1 font-medium text-[color:var(--fg-soft)]"
        style={{ fontFamily: "var(--font-jp-serif)" }}
      >
        まだ
      </div>
      <p className="text-caption text-[color:var(--fg-faint)] leading-relaxed">
        문법 카드 준비 중. <br />
        <code className="text-label">scripts/generate-grammar.ts</code>로 시드 후 다시 열어주세요.
      </p>
    </div>
  );
}

function GrammarQuiz({
  card,
  seed,
  onResolved,
}: {
  card: GrammarCard;
  seed: number;
  onResolved: (wasCorrect: boolean) => void;
}) {
  // Pick one quiz deterministically per (card, seed).
  const quizIndex = Math.abs(seed) % card.quizzes.length;
  const quiz: GrammarPatternQuiz | ParticleContrastQuiz = card.quizzes[quizIndex];
  const { correct, choices } = generateGrammarQuizChoices(quiz, seed);

  const allGrammar = useCardsStore((s) => s.grammar);
  const allVocab = useCardsStore((s) => s.vocab);
  const sentenceSrc = quiz.sentenceRuby ?? quiz.sentence;
  const filledBack = sentenceSrc.replace("＿＿＿", `[[${correct}]]`);

  return (
    <QuizCard
      memoKey={`grammar:${card.type === "pattern" ? "pattern" : "particle"}:${card.id}`}
      speak={filledBack}
      question={
        <div>
          <div
            className="text-[19px] leading-[1.85] font-medium mb-3"
            style={{
              fontFamily: "var(--font-jp-serif)",
              color: "var(--fg)",
              letterSpacing: "-0.01em",
            }}
          >
            <RubyText text={sentenceSrc} />
          </div>
          <div className="text-caption text-[color:var(--fg-faint)] leading-relaxed break-keep [overflow-wrap:anywhere]">
            {quiz.translation}
          </div>
        </div>
      }
      subtitle="빈칸에 들어갈 말은?"
      input={{
        mode: "choice",
        choices,
        correct,
        choiceFontFamily: "var(--font-jp-sans)",
      }}
      explainChoice={(choice) => explainGrammarChoice(allGrammar, card, choice, allVocab, correct)}
      back={<GrammarQuizBack card={card} filledBack={filledBack} translation={quiz.translation} />}
      onResolved={onResolved}
      minQuestionHeight={180}
    />
  );
}
