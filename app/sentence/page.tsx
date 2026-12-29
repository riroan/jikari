"use client";

import { Suspense, useMemo, useState } from "react";
import { explainSentenceChoice } from "@/components/explain-sentence-choice";
import { useIsClient } from "@/lib/use-is-client";
import { SubjectLevelChips } from "@/components/LevelChips";
import { RankStrip } from "@/components/RankStrip";
import { useSearchParams } from "next/navigation";
import { useStudiedFirst } from "@/lib/studied-first";
import { useStudyDeck } from "@/lib/use-study-deck";
import { useIdsAtLevel, useLevel, useStudyMode } from "@/lib/use-level";
import { ModePageShell } from "@/components/ModePageShell";
import { QuizCard } from "@/components/QuizCard";
import { StudyCard } from "@/components/StudyCard";
import { EmptyCardsState } from "@/components/EmptyCardsState";
import { SentenceFilled } from "@/components/SentenceFilled";
import { RubyText } from "@/components/Furigana";
import {
  AUDIO_FIRST_KEY,
  AUDIO_FIRST_MIN_BOX,
  AudioFirstPrompt,
  blankedSpeech,
  isOnOff,
} from "@/components/AudioFirstPrompt";
import { useLocalPref } from "@/lib/use-local-pref";
import { useStore } from "@/lib/store";
import { RunKey, WeakEmptyNotice } from "@/components/RunKey";
import { useWeakIds } from "@/lib/use-weak-ids";
import { SessionSummary } from "@/components/SessionSummary";
import { useQuizRun } from "@/lib/use-quiz-run";
import { useStudyAgain } from "@/lib/use-study-again";
import { useRestingIds } from "@/lib/use-resting";
import { withoutResting } from "@/lib/srs";
import { generateSentenceChoices, getSentence } from "@/lib/data";
import { useCardsStore } from "@/lib/cards-store";
import { adaptiveDeck } from "@/lib/adaptive-deck";
import { shuffleIds } from "@/lib/deck";
import { difficultyOfJlpt, ratingOf, jlptDifficulty, quantizeRating } from "@/lib/rating";
import { knownKanjiDifficulty, useKnownKanji } from "@/lib/known-kanji";
import type { SentenceCard } from "@/lib/types";



export default function SentencePage() {
  return (
    <Suspense fallback={<Shell />}>
      <RunKey>
        <SentencePageInner />
      </RunKey>
    </Suspense>
  );
}

function SentencePageInner() {
  const mounted = useIsClient();

  const searchParams = useSearchParams();
  const mode = useStudyMode();
  const rankKey = mode === "rank" ? "sentence" as const : undefined;
  const { level } = useLevel("sentence");

  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const markKnown = useStore((s) => s.markKnown);
  const getBox = useStore((s) => s.getBox);
  const [audioFirst] = useLocalPref(AUDIO_FIRST_KEY, "off", isOnOff);
  const sentenceIds = useIdsAtLevel("sentence", useCardsStore((s) => s.sentenceIds), level);
  const sentenceById = useCardsStore((s) => s.sentenceById);
  const vocabByWord = useCardsStore((s) => s.vocabByWord);
  const rating = ratingOf(useStore((s) => s.ratings), "sentence");
  const ratingTier = quantizeRating(rating);
  // 난이도를 골랐으면 그 레벨 한가운데를 겨눈다 — 내 레이팅과 멀다고 덜 나오면 안 된다.
  const target = level ? difficultyOfJlpt(level) : ratingTier;
  const known = useKnownKanji();

  const [epoch, setEpoch] = useState(0);
  const [index, setIndex] = useState(0);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));

  const [weakIds, emptyWeak] = useWeakIds("sentence", sentenceIds);
  const resting = useRestingIds("sentence", epoch);
  const mixedDeck = useMemo(
    () =>
      weakIds
        ? shuffleIds(weakIds, seed + epoch * 7919)
        : adaptiveDeck({
            mode: "sentence",
            ids: withoutResting(sentenceIds, resting),
            seed: seed + epoch * 7919,
            rating: target,
            difficultyOf: (id) => {
              const c = sentenceById.get(id);
              return knownKanjiDifficulty(jlptDifficulty(c), c ? c.sentence.replace("＿＿＿", c.blank) : "", known);
            },
            // 활용된 빈칸(飲んで)은 단어장에 없어 중간으로 친다
            freqOf: (id) => vocabByWord.get(sentenceById.get(id)?.blank ?? "")?.freq,
            getBox,
            states: useStore.getState().learningStates,
          }),
    // quantized, not raw rating: re-sample once the rating has actually moved.
    [weakIds, seed, epoch, sentenceIds, getBox, sentenceById, vocabByWord, target, known, resting]
  );

  // 연습은 배운 카드부터
  const quizDeck = useStudiedFirst(mode === "quiz" && !weakIds, "sentence", mixedDeck, sentenceIds, seed + epoch);
  // 공부는 난이도순 고정, 마지막으로 본 카드부터
  const deck = useStudyDeck({
    subject: "sentence", study: mode === "study", ids: sentenceIds, level, only: weakIds, weak: searchParams.get("weak") === "1", resting,
    quizDeck, index, setIndex,
  });

  const run = useQuizRun(deck.length, undefined, undefined, mode !== "study");
  const studyAgain = useStudyAgain();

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

  if (sentenceIds.length === 0) {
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
          rankKey={rankKey}
        />
      </Shell>
    );
  // 공부 모드: "다시 학습"한 카드가 차례가 되면 끼워 넣는다.
  const cardId = (mode === "study" ? studyAgain.dueId : null) ?? run.retryId ?? deck[index % deck.length] ?? sentenceIds[0];
  const card: SentenceCard | undefined = getSentence(cardId);
  if (!card) {
    return <Shell />;
  }

  const useAudio =
    audioFirst === "on" && getBox("sentence", card.id) >= AUDIO_FIRST_MIN_BOX;

  return (
    <Shell>
      {emptyWeak && <WeakEmptyNotice />}
      {mode === "study" ? (
        <StudyCard
          body={<SentenceFilled card={card} />}
          speak={card.sentence.replace("＿＿＿", card.blank)}
          grade={{ mode: "sentence", cardId: card.id, difficulty: jlptDifficulty(card) }}
          hideable
          again={studyAgain.dueId === card.id}
          onJudged={(known) => studyAgain.judged(card.id, known, advance)}
          shadow
          position={index + 1}
          total={deck.length}
          onRestart={() => setIndex(0)}
          onPrev={retreat}
          onNext={advance}
        />
      ) : (
        <SentenceQuiz
          // Remount per card only when audio-first is active (resets 「문장 보기」); off = untouched.
          key={useAudio ? `${card.id}:${index}:${epoch}` : undefined}
          audioFirst={useAudio}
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
                undefined,
                undefined,
                rankKey,
              );
              recordQuizResult("sentence", wasCorrect);
            }
            run.record(card.id, wasCorrect, card.sentence, card.blank, card.sentence.replace("＿＿＿", card.blank), `sentence:${card.id}`);
            if (!run.retrying) advance();
          }}
          // 새 카드·낮은 상자를 맞혔을 때만: 「이미 잘 알아요」 — review 대신 쉬게 하고 정답으로 센다.
          onKnown={
            rankKey || run.retrying || getBox("sentence", card.id) > 2
              ? undefined
              : () => {
                  markKnown("sentence", card.id);
                  recordQuizResult("sentence", true);
                  run.record(card.id, true, card.sentence, card.blank, card.sentence.replace("＿＿＿", card.blank), `sentence:${card.id}`);
                  advance();
                }
          }
        />
      )}
    </Shell>
  );
}

function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <ModePageShell statKey="sentence" dueKey="sentence_vocab" title="文章" afterHeader={<ShellTop />}>
      {children}
    </ModePageShell>
  );
}

function ShellTop() {
  return useStudyMode() === "rank" ? <RankStrip rankKey="sentence" /> : <SubjectLevelChips subject="sentence" />;
}

function EmptyState() {
  return (
    <EmptyCardsState
      label="문장 카드가 아직 없어요."
      hint="scripts/add-sentence.ts로 시드 필요"
    />
  );
}

function SentenceQuiz({
  card,
  seed,
  audioFirst,
  onResolved,
  onKnown,
}: {
  audioFirst: boolean;
  card: SentenceCard;
  seed: number;
  onResolved: (correct: boolean) => void;
  /** 맞힌 뒤 「이미 잘 알아요 · 다시 안 보기」 (QuizCard onKnown) */
  onKnown?: () => void;
}) {
  const choices = generateSentenceChoices(card, seed);
  const vocabByWord = useCardsStore((st) => st.vocabByWord);
  const vocab = useCardsStore((st) => st.vocab);
  // 고른 오답 단어가 무슨 뜻인지 (단어 카드에 있으면, 활용형은 원형으로): "止める とめる · 세우다 · 과거형"
  const explainChoice = (choice: string) => explainSentenceChoice(vocab, vocabByWord, choice, card.blank);
  const sentenceText = (
    <div
      className="text-h2 leading-[1.8] font-medium mb-3"
      style={{
        fontFamily: "var(--font-jp-serif)",
        color: "var(--fg)",
        letterSpacing: "-0.01em",
      }}
    >
      {card.sentenceRuby ? <RubyText text={card.sentenceRuby} /> : card.sentence}
    </div>
  );
  return (
    <QuizCard
      memoKey={`sentence:${card.id}`}
      speak={card.sentence.replace("＿＿＿", card.blank)}
      question={
        <div>
          {audioFirst ? (
            <AudioFirstPrompt speakText={blankedSpeech(card.sentence)}>
              {sentenceText}
            </AudioFirstPrompt>
          ) : (
            sentenceText
          )}
          <div className="text-caption text-[color:var(--fg-faint)] leading-relaxed break-keep [overflow-wrap:anywhere]">
            {card.translation}
          </div>
        </div>
      }
      subtitle="빈칸에 들어갈 말은?"
      explainChoice={explainChoice}
      input={{
        mode: "choice",
        choices: choices.choices,
        correct: choices.correct,
        choiceFontFamily: "var(--font-jp-sans)",
      }}
      back={<SentenceFilled card={card} />}
      onResolved={onResolved}
      onKnown={onKnown}
      minQuestionHeight={0}
    />
  );
}
