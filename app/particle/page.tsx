"use client";

import { Suspense, useMemo, useState } from "react";
import { JpNote } from "@/components/JpNote";
import { explainParticleChoice } from "@/components/explain-grammar-choice";
import { useIsClient } from "@/lib/use-is-client";
import { useSearchParams } from "next/navigation";
import { ModePageShell } from "@/components/ModePageShell";
import { QuizCard } from "@/components/QuizCard";
import { StudyCard } from "@/components/StudyCard";
import { EmptyCardsState } from "@/components/EmptyCardsState";
import { RubyText } from "@/components/Furigana";
import { useStore } from "@/lib/store";
import { SessionSummary } from "@/components/SessionSummary";
import { useQuizRun } from "@/lib/use-quiz-run";
import { generateSentenceChoices, getSentence } from "@/lib/data";
import { useCardsStore } from "@/lib/cards-store";
import { shuffleIds, weightedShuffleIds } from "@/lib/deck";
import { INITIAL_RATING, jlptDifficulty, quantizeRating } from "@/lib/rating";
import { ConfusableNote } from "@/components/ConfusableNote";
import { PARTICLE_INFO } from "@/lib/particle-info";
import type { SentenceCard } from "@/lib/types";

type StudyMode = "study" | "quiz";

const BLANK = "＿＿＿";

export default function ParticlePage() {
  return (
    <Suspense fallback={<Shell />}>
      <ParticlePageInner />
    </Suspense>
  );
}

function ParticlePageInner() {
  const mounted = useIsClient();

  const searchParams = useSearchParams();
  const mode: StudyMode = searchParams.get("mode") === "study" ? "study" : "quiz";

  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const getBox = useStore((s) => s.getBox);
  const particleIds = useCardsStore((s) => s.particleIds);
  const sentenceById = useCardsStore((s) => s.sentenceById);
  // Particle cards are sentence cards, so they share the "sentence" rating too.
  const rating = useStore((s) => s.ratings.sentence ?? INITIAL_RATING);
  const ratingTier = quantizeRating(rating);

  const [epoch, setEpoch] = useState(0);
  const [index, setIndex] = useState(0);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));

  const deck = useMemo(
    () =>
      mode === "study"
        ? shuffleIds(particleIds, seed + epoch * 7919)
        : weightedShuffleIds(
            particleIds,
            // Particle review() also writes under mode 'sentence' — see onResolved.
            (id) => getBox("sentence", id),
            seed + epoch * 7919,
            {
              difficultyOf: (id) => jlptDifficulty(sentenceById.get(id)),
              rating: ratingTier,
            },
          ),
    // ratingTier, not rating: re-sample once the rating has actually moved.
    [mode, seed, epoch, particleIds, getBox, sentenceById, ratingTier]
  );

  const run = useQuizRun(deck.length, undefined, undefined, mode !== "study");

  const advance = () => {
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
    setIndex((i) => {
      if (i === 0) {
        setEpoch((e) => Math.max(0, e - 1));
        return deck.length - 1;
      }
      return i - 1;
    });
  };

  if (!mounted) {
    return <Shell />;
  }

  if (particleIds.length === 0) {
    return (
      <Shell>
        <EmptyState />
      </Shell>
    );
  }

  // index % length: the deck is re-sampled when the rating tier moves, so it
  // can shrink under a mid-deck index. Wrap instead of falling off the end.
  if (run.summary)
    return (
      <Shell>
        <SessionSummary
          summary={run.summary}
          onRetry={run.retryMissed}
          onNext={run.next}
        />
      </Shell>
    );
  const cardId = run.retryId ?? deck[index % deck.length] ?? particleIds[0];
  const card: SentenceCard | undefined = getSentence(cardId);
  if (!card) {
    return <Shell />;
  }

  return (
    <Shell>
      {mode === "study" ? (
        <StudyCard
          body={<ParticleStudyBody card={card} />}
          speak={card.sentence.replace("＿＿＿", card.blank)}
          hideable
          position={index + 1}
          total={deck.length}
          onPrev={retreat}
          onNext={advance}
        />
      ) : (
        <ParticleQuiz
          card={card}
          seed={seed + index + epoch * 977}
          onResolved={(wasCorrect) => {
            if (!run.retrying) {
              review(
                "sentence",
                card.id,
                wasCorrect,
                "choice",
                jlptDifficulty(card),
              );
              recordQuizResult("particle", wasCorrect);
            }
            run.record(card.id, wasCorrect, card.sentence, card.blank, card.sentence.replace("＿＿＿", card.blank), `sentence:${card.id}`);
            if (!run.retrying) advance();
          }}
        />
      )}
    </Shell>
  );
}

function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <ModePageShell statKey="particle" dueKey="sentence_particle" title="助詞">
      {children}
    </ModePageShell>
  );
}

function EmptyState() {
  return (
    <EmptyCardsState
      label="조사 빈칸 카드가 아직 없어요."
      hint='sentence category="particle" 시드 필요'
    />
  );
}

function ParticleQuiz({
  card,
  seed,
  onResolved,
}: {
  card: SentenceCard;
  seed: number;
  onResolved: (correct: boolean) => void;
}) {
  const choices = generateSentenceChoices(card, seed);
  return (
    <QuizCard
      memoKey={`sentence:${card.id}`}
      speak={card.sentence.replace("＿＿＿", card.blank)}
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
            {card.sentenceRuby ? (
              <RubyText text={card.sentenceRuby} />
            ) : (
              card.sentence
            )}
          </div>
          <div className="text-caption text-[color:var(--fg-faint)] leading-relaxed break-keep [overflow-wrap:anywhere]">
            {card.translation}
          </div>
        </div>
      }
      subtitle="빈칸에 들어갈 조사는?"
      // 고른 조사의 쓰임 한 줄 — 정답 조사의 설명(정답 면)과 나란히 비교된다.
      explainChoice={explainParticleChoice}
      input={{
        mode: "choice",
        choices: choices.choices,
        correct: choices.correct,
        choiceFontFamily: "var(--font-jp-sans)",
      }}
      back={<ParticleQuizBack card={card} />}
      onResolved={onResolved}
      minQuestionHeight={0}
    />
  );
}

/** After answering: filled sentence + 왜 이 조사인지 (PARTICLE_INFO). */
function ParticleQuizBack({ card }: { card: SentenceCard }) {
  const hasRuby = Boolean(card.sentenceRuby);
  const src = (card.sentenceRuby ?? card.sentence).replace(
    BLANK,
    `[[${card.blankRuby ?? card.blank}]]`,
  );
  const info = PARTICLE_INFO[card.blank];
  return (
    <div className="flex flex-col gap-4">
      <div
        className="text-h2 leading-[1.8] font-medium"
        style={{
          fontFamily: "var(--font-jp-serif)",
          color: "var(--fg)",
          letterSpacing: "-0.01em",
        }}
      >
        {hasRuby || src.includes("[[") ? <RubyText text={src} /> : src}
      </div>
      <div className="text-caption text-[color:var(--fg-faint)] leading-relaxed break-keep [overflow-wrap:anywhere]">
        {card.translation}
      </div>
      {info && <ParticleInfoBlock particle={card.blank} info={info} />}
      <ConfusableNote kind="particle" refId={card.blank} defaultOpen />
    </div>
  );
}

function ParticleStudyBody({ card }: { card: SentenceCard }) {
  const hasRuby = Boolean(card.sentenceRuby);
  const sentenceSrc = card.sentenceRuby ?? card.sentence;
  const answerSrc = card.blankRuby ?? card.blank;
  const [before, after] = sentenceSrc.split(BLANK);
  const info = PARTICLE_INFO[card.blank];

  return (
    <div className="flex flex-col gap-4">
      {info && (
        <div data-answer>
          <ParticleInfoBlock particle={card.blank} info={info} flush />
        </div>
      )}
      <div
        className="text-h2 leading-[1.8] font-medium"
        style={{
          fontFamily: "var(--font-jp-serif)",
          color: "var(--fg)",
          letterSpacing: "-0.01em",
        }}
      >
        {hasRuby ? <RubyText text={before ?? ""} /> : before}
        {/* 답 가리기: 조사 자리를 흐려 스스로 떠올려 보게 */}
        <span data-answer className="text-[color:var(--accent-progress-text)] font-semibold">
          {hasRuby ? <RubyText text={answerSrc} /> : answerSrc}
        </span>
        {after !== undefined && (hasRuby ? <RubyText text={after} /> : after)}
      </div>
      <div className="text-small text-[color:var(--fg-soft)] leading-relaxed break-keep [overflow-wrap:anywhere]">
        {card.translation}
      </div>
      <div data-answer>
        <ConfusableNote kind="particle" refId={card.blank} />
      </div>
    </div>
  );
}

function ParticleInfoBlock({
  particle,
  info,
  flush = false,
}: {
  particle: string;
  info: { label: string; gloss: string; note: string };
  /** 카드 맨 위에 놓일 때 — 위에 나눌 것이 없으므로 구분선을 뺀다. */
  flush?: boolean;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${flush ? "" : "pt-3 border-t border-[color:var(--line)]"}`}>
      <div className="flex items-baseline gap-2">
        <span
          className="text-title font-semibold text-[color:var(--accent-progress-text)]"
          style={{ fontFamily: "var(--font-jp-sans)" }}
        >
          {particle}
        </span>
        <span className="text-caption tracking-label text-[color:var(--fg-faint)] uppercase">
          {info.label}
        </span>
        <span className="text-label text-[color:var(--fg-soft)]">{info.gloss}</span>
      </div>
      <div className="text-caption text-[color:var(--fg-soft)] leading-relaxed break-keep [overflow-wrap:anywhere]">
        <JpNote text={info.note} />
      </div>
    </div>
  );
}

