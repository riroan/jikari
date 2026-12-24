"use client";

import { JpNote } from "@/components/JpNote";
import { explainGrammarChoice } from "@/components/explain-grammar-choice";
import { GrammarQuizBack } from "@/components/GrammarQuizBack";
import { Suspense, useMemo, useState } from "react";
import { useIsClient } from "@/lib/use-is-client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ModePageShell } from "@/components/ModePageShell";
import { QuizCard } from "@/components/QuizCard";
import { StudyCard } from "@/components/StudyCard";
import { RubyText, stripRuby } from "@/components/Furigana";
import { SpeakButton } from "@/components/SpeakButton";
import { useStore } from "@/lib/store";
import { SessionSummary } from "@/components/SessionSummary";
import { useQuizRun } from "@/lib/use-quiz-run";
import {
  generateGrammarQuizChoices,
  getGrammar,
} from "@/lib/data";
import { GrammarConnection } from "@/components/GrammarConnection";
import { meaningWithoutFormula } from "@/lib/grammar-connection";
import { ConfusableNote } from "@/components/ConfusableNote";
import { compoundWordsFor } from "@/lib/compound-verbs";
import { useCardsStore } from "@/lib/cards-store";
import { relatedPatterns } from "@/lib/grammar-lookup";
import { passagesUsing } from "@/lib/passage-grammar";
import { passageById } from "@/lib/passages";
import { shuffleIds, weightedShuffleIds } from "@/lib/deck";
import { INITIAL_RATING, jlptDifficulty, quantizeRating } from "@/lib/rating";
import { fitFontSize } from "@/lib/fit-text";
import type {
  GrammarCard,
  GrammarPatternCard,
  GrammarPatternQuiz,
  ParticleContrastCard,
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

function GrammarStudyBody({
  card,
  onJump,
}: {
  card: GrammarCard;
  onJump?: (id: string) => void;
}) {
  if (card.type === "pattern") return <PatternStudyBody card={card} onJump={onJump} />;
  return <ParticleStudyBody card={card} />;
}

function PatternStudyBody({
  card,
  onJump,
}: {
  card: GrammarPatternCard;
  onJump?: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div style={{ containerType: "inline-size" }}>
        <div
          className="font-semibold leading-[1.3] text-[color:var(--fg)] break-keep [overflow-wrap:anywhere]"
          style={{
            fontFamily: "var(--font-jp-serif)",
            letterSpacing: "-0.01em",
            // 한 줄에 맞추되 22px 아래로는 줄이지 않는다 — 그보다 길면 줄바꿈.
            fontSize: fitFontSize(card.pattern.length > 10 ? 26 : 34, card.pattern, 22),
          }}
        >
          <RubyText text={card.pattern} />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <div className="text-caption text-[color:var(--fg-faint)] tracking-tab">
          韓
        </div>
        <div data-answer className="text-body text-[color:var(--accent-korean)] font-medium break-keep [overflow-wrap:anywhere]">
          {card.koreanStructure}
        </div>
      </div>

      <GrammarConnection id={card.id} labeled />

      <div className="flex flex-col gap-1">
        <div className="text-caption text-[color:var(--fg-faint)] tracking-tab">
          意味
        </div>
        <div data-answer className="text-meta text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">
          <JpNote text={meaningWithoutFormula(card.id, card.meaningKo)} />
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-[color:var(--line)] pt-5">
        {card.examples.map((ex, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <div className="text-caption text-[color:var(--fg-faint)] tracking-tab">
                例 {idx + 1}
              </div>
              <div
                className="text-[16px] leading-[1.8] text-[color:var(--fg)]"
                style={{ fontFamily: "var(--font-jp-serif)" }}
              >
                <RubyText text={ex.jp} />
              </div>
              <div data-answer className="text-caption text-[color:var(--fg-faint)] leading-relaxed break-keep [overflow-wrap:anywhere]">
                {ex.ko}
              </div>
            </div>
            <SpeakButton text={stripRuby(ex.jp)} />
          </div>
        ))}
      </div>

      <RelatedPatterns card={card} onJump={onJump} />
      <ConfusableNote kind="grammar" refId={card.id} onJump={onJump} />
      <InPassages card={card} />
      <CompoundWords card={card} />
    </div>
  );
}

/** 이 문형이 쓰인 짧은 글 — 카드에서 배운 꼴을 이어진 글 속에서 다시 만난다. */
function InPassages({ card }: { card: GrammarPatternCard }) {
  const passages = passagesUsing(card.id).slice(0, 3).flatMap((id) => passageById.get(id) ?? []);
  if (!passages.length) return null;
  return (
    <div className="flex flex-col gap-1 border-t border-[color:var(--line)] pt-3" data-testid="grammar-in-passages">
      <div className="text-caption text-[color:var(--fg-faint)] tracking-label">글에서 보기</div>
      {passages.map((p) => (
        <Link
          key={p.id}
          href={`/passages?id=${p.id}`}
          className="flex min-h-[44px] items-baseline gap-3 text-left"
        >
          <span className="text-meta text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4">{p.title}</span>
          <span className="text-caption text-[color:var(--fg-faint)]">
            {p.kind} · N{p.level}
          </span>
        </Link>
      ))}
    </div>
  );
}

/** 복합동사 문형 (〜合う) — 단어장에 있는 그 짜임의 단어 (話し合う · 助け合う …). */
function CompoundWords({ card }: { card: GrammarPatternCard }) {
  const vocab = useCardsStore((s) => s.vocab);
  const words = useMemo(() => compoundWordsFor(card.id, vocab).slice(0, 6), [card.id, vocab]);
  if (!words.length) return null;
  return (
    <div className="flex flex-col gap-1 border-t border-[color:var(--line)] pt-3" data-testid="grammar-compound-words">
      <div className="text-caption text-[color:var(--fg-faint)] tracking-label">이 짜임의 단어</div>
      {words.map((w) => (
        <div key={w.id} className="flex min-h-[32px] items-baseline gap-3">
          <span lang="ja" className="shrink-0 text-meta text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {w.word}
          </span>
          <span className="min-w-0 text-caption text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{w.koreanMeanings[0]}</span>
        </div>
      ))}
    </div>
  );
}

/** 풀이가 짚는 다른 문형 (「〜ばよかった」) — 눌러서 그 카드로 간다. */
function RelatedPatterns({ card, onJump }: { card: GrammarPatternCard; onJump?: (id: string) => void }) {
  const all = useCardsStore((s) => s.grammar);
  const related = relatedPatterns(all, card);
  if (!related.length) return null;
  return (
    <div className="flex flex-col gap-1 border-t border-[color:var(--line)] pt-3">
      <div className="text-caption text-[color:var(--fg-faint)] tracking-label">같이 보기</div>
      {related.map((p) => (
        <button
          key={p.id}
          type="button"
          disabled={!onJump}
          onClick={() => onJump?.(p.id)}
          className="flex min-h-[44px] items-baseline gap-3 text-left"
          aria-label={`${p.pattern} 카드로 이동`}
        >
          <span lang="ja" className="shrink-0 text-meta text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {p.pattern}
          </span>
          <span className="min-w-0 text-caption text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{p.koreanStructure}</span>
        </button>
      ))}
    </div>
  );
}

function ParticleStudyBody({ card }: { card: ParticleContrastCard }) {
  const [p1, p2] = card.particles;
  const group1 = card.examples.filter((e) => e.particle === p1);
  const group2 = card.examples.filter((e) => e.particle === p2);

  return (
    <div className="flex flex-col gap-6">
      <div
        className="text-[32px] font-semibold text-[color:var(--fg)]"
        style={{ fontFamily: "var(--font-jp-serif)" }}
      >
        {p1} <span className="text-[color:var(--fg-faint)] text-[24px]">vs</span> {p2}
      </div>

      <div className="flex flex-col gap-1">
        <div className="text-caption text-[color:var(--fg-faint)] tracking-tab">
          規則
        </div>
        <div className="text-meta text-[color:var(--accent-korean)] leading-relaxed break-keep [overflow-wrap:anywhere]">
          <JpNote text={card.rule} />
        </div>
      </div>

      <ParticleGroup particle={p1} items={group1} />
      <ParticleGroup particle={p2} items={group2} />
    </div>
  );
}

function ParticleGroup({
  particle,
  items,
}: {
  particle: string;
  items: ParticleContrastCard["examples"];
}) {
  return (
    <div className="flex flex-col gap-3 border-t border-[color:var(--line)] pt-4">
      <div
        className="text-small font-medium text-[color:var(--fg-soft)]"
        style={{ fontFamily: "var(--font-jp-sans)" }}
      >
        {particle}
      </div>
      {items.map((ex, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <div className="flex-1 min-w-0 flex flex-col gap-0.5">
            <div
              className="text-meta leading-[1.7] text-[color:var(--fg)]"
              style={{ fontFamily: "var(--font-jp-serif)" }}
            >
              <RubyText text={ex.jp} />
            </div>
            <div data-answer className="text-label text-[color:var(--fg-faint)] break-keep [overflow-wrap:anywhere]">{ex.ko}</div>
          </div>
          <SpeakButton text={stripRuby(ex.jp)} />
        </div>
      ))}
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
