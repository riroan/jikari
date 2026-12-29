"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import { explainGrammarChoice } from "@/components/explain-grammar-choice";
import { GrammarQuizBack } from "@/components/GrammarQuizBack";
import { useIsClient } from "@/lib/use-is-client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RunKey } from "@/components/RunKey";
import { LevelEmpty, SubjectLevelChips } from "@/components/LevelChips";
import { RankStrip } from "@/components/RankStrip";
import { useStudyAgain } from "@/lib/use-study-again";
import { useRestingIds } from "@/lib/use-resting";
import { grammarOfCard, useStudiedFirst } from "@/lib/studied-first";
import { useStudyDeck } from "@/lib/use-study-deck";
import { useIdsAtLevel, useLevel, useStudyMode } from "@/lib/use-level";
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
import { adaptiveDeck } from "@/lib/adaptive-deck";
import { difficultyOfJlpt, ratingOf, jlptDifficulty, quantizeRating } from "@/lib/rating";
import type {
  GrammarCard,
  GrammarPatternQuiz,
  ParticleContrastQuiz,
} from "@/lib/types";

type GrammarTab = "pattern" | "particle" | "casual";

export default function GrammarPage() {
  return (
    <Suspense fallback={<Shell />}>
      <RunKey>
        <GrammarPageInner />
      </RunKey>
    </Suspense>
  );
}

/** 탭의 카드 id. all = 탭을 나누지 않고 전부 (랭크전). */
function useTabIds(tab: GrammarTab, all: boolean): readonly string[] {
  const patternIds = useCardsStore((s) => s.grammarPatternIds);
  const particleIds = useCardsStore((s) => s.grammarParticleContrastIds);
  const casualIds = useCardsStore((s) => s.grammarCasualIds);
  // 랭크전은 탭을 나누지 않고 문법 전체에서 낸다.
  return useMemo(
    () =>
      all ? [...new Set([...patternIds, ...casualIds, ...particleIds])]
      : tab === "particle" ? particleIds
      : tab === "casual" ? casualIds
      : patternIds,
    [all, tab, patternIds, casualIds, particleIds],
  );
}

function GrammarPageInner() {
  const mounted = useIsClient();

  const searchParams = useSearchParams();
  const mode = useStudyMode();
  const rankKey = mode === "rank" ? "grammar" as const : undefined;
  const tabParam = searchParams.get("tab");
  const tab: GrammarTab = tabParam === "particle" || tabParam === "casual" ? tabParam : "pattern";

  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const getBox = useStore((s) => s.getBox);
  const tabIds = useTabIds(tab, !!rankKey);
  const { level } = useLevel("grammar", tabIds);
  const ids = useIdsAtLevel("grammar", tabIds, level);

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
  const grammarById = useCardsStore((s) => s.grammarById);
  const rating = ratingOf(useStore((s) => s.ratings), "grammar");
  const ratingTier = quantizeRating(rating);
  // 난이도를 골랐으면 그 레벨 한가운데를 겨눈다 — 내 레이팅과 멀다고 덜 나오면 안 된다.
  const target = level ? difficultyOfJlpt(level) : ratingTier;
  const grammarCardId = useCallback(
    (id: string) => `${grammarById.get(id)?.type === "pattern" ? "pattern" : "particle"}:${id}`,
    [grammarById],
  );
  const mixedDeck = useMemo(
    () =>
      adaptiveDeck({
        mode: "grammar",
        ids,
        difficultyOf: (id) => jlptDifficulty(grammarById.get(id)),
        cardIdOf: grammarCardId,
        seed: seed + epoch * 7919,
        rating: target,
        getBox,
        states: useStore.getState().learningStates,
      }),
    // quantized, not raw rating: re-sample once the rating has actually moved.
    [seed, epoch, ids, getBox, grammarById, grammarCardId, target],
  );

  const resting = useRestingIds("grammar", epoch);
  // 연습은 배운 카드부터
  const quizDeck = useStudiedFirst(mode === "quiz", "grammar", mixedDeck, ids, seed + epoch, grammarOfCard);
  // 공부는 난이도순 고정, 마지막으로 본 카드부터
  const deck = useStudyDeck({
    subject: "grammar", study: mode === "study", ids, level, filter: tab, resting, cardIdOf: grammarCardId,
    quizDeck, index, setIndex,
  });

  const studyAgain = useStudyAgain();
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
          rankKey={rankKey}
        />
      </Shell>
    );
  const cardId = run.retryId ?? jumpId ?? (mode === "study" ? studyAgain.dueId : null) ?? deck[index % deck.length];
  const card = cardId ? getGrammar(cardId) : undefined;

  if (!mounted) {
    return <Shell tab={tab} />;
  }

  if (!card) {
    return (
      <Shell tab={tab}>
        {tabIds.length > 0 ? <LevelEmpty /> : <EmptyState />}
      </Shell>
    );
  }

  return (
    <Shell tab={tab}>
      {mode === "study" ? (
        <StudyCard
          body={<GrammarStudyBody card={card} onJump={(id) => grammarById.has(id) && setJumpId(id)} />}
          speak={card.examples[0]?.jp}
          grade={{ mode: "grammar", cardId: grammarCardId(card.id), difficulty: jlptDifficulty(card) }}
          again={studyAgain.dueId === card.id}
          onJudged={(known) => studyAgain.judged(card.id, known, advance)}
          hideable
          position={index + 1}
          total={deck.length}
          onRestart={() => { setJumpId(null); setIndex(0); }}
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
                undefined,
                undefined,
                rankKey,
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
      afterHeader={<ShellTop tab={tab} />}
    >
      {children}
    </ModePageShell>
  );
}

function ShellTop({ tab }: { tab: GrammarTab }) {
  const pool = useTabIds(tab, false);
  if (useStudyMode() === "rank") return <RankStrip rankKey="grammar" />;
  return (
    <>
      <TabBar active={tab} />
      <SubjectLevelChips subject="grammar" pool={pool} />
    </>
  );
}

function TabBar({ active }: { active: GrammarTab }) {
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") === "study" ? "study" : "quiz";
  const modeParam = mode === "study" ? "&mode=study" : "";
  const counts = { pattern: useTabIds("pattern", false).length, particle: useTabIds("particle", false).length, casual: useTabIds("casual", false).length };

  return (
    <div role="tablist" aria-label="문법 종류" className="-mt-2 mb-4 flex flex-wrap gap-1.5">
      <TabLink
        href={`/grammar?tab=pattern${modeParam}`}
        label="문형"
        count={counts.pattern}
        active={active === "pattern"}
      />
      <TabLink
        href={`/grammar?tab=particle${modeParam}`}
        label="조사"
        count={counts.particle}
        active={active === "particle"}
      />
      <TabLink
        href={`/grammar?tab=casual${modeParam}`}
        label="회화체"
        count={counts.casual}
        active={active === "casual"}
      />
    </div>
  );
}

function TabLink({
  href,
  label,
  count,
  active,
}: {
  href: string;
  label: string;
  count: number;
  active: boolean;
}) {
  return (
    <Link
      role="tab"
      aria-selected={active}
      href={href}
      className={`hit-44 inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-sm border text-caption transition-colors ${
        active
          ? "border-[color:var(--fg)] text-[color:var(--fg)]"
          : "border-[color:var(--line)] text-[color:var(--fg-faint)] hover:text-[color:var(--fg-soft)]"
      }`}
    >
      {label}
      <span className="tabular-nums text-tiny">{count}</span>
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
            className="text-h2 leading-[1.8] font-medium mb-3"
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
      minQuestionHeight={0}
    />
  );
}
