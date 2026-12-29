"use client";

import { Suspense, useMemo, useState } from "react";
import { useIsClient } from "@/lib/use-is-client";
import { KanjiBack } from "@/components/KanjiBack";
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
import { useStore } from "@/lib/store";
import { RunKey, WeakEmptyNotice } from "@/components/RunKey";
import { useWeakIds } from "@/lib/use-weak-ids";
import { SessionSummary } from "@/components/SessionSummary";
import { useQuizRun } from "@/lib/use-quiz-run";
import { useStudyAgain } from "@/lib/use-study-again";
import { generateKanjiChoices, generateKanjiFromPartsChoices, generateKanjiFromReadingChoices, getKanji, hashSeed } from "@/lib/data";
import { useCardsStore } from "@/lib/cards-store";
import { adaptiveDeck } from "@/lib/adaptive-deck";
import { shuffleIds } from "@/lib/deck";
import { difficultyOfJlpt, ratingOf, expectedScore, jlptDifficulty, quantizeRating } from "@/lib/rating";
import { pickMode, withoutResting } from "@/lib/srs";
import { useRestingIds } from "@/lib/use-resting";
import { preferredFor, settleConfusion } from "@/lib/confusion";
import { normalizeJapanese } from "@/lib/normalize";
import { explainKanjiReadingChoice } from "@/components/explain-kanji-reading";
import { useKanjiMissExample } from "@/lib/use-miss-example";
import type { KanjiCard } from "@/lib/types";
import { partsOf } from "@/lib/kanji-parts";
import { generateSoundSeriesQuiz } from "@/lib/sound-quiz";
import { KanjiStudyBody } from "@/components/KanjiStudyBody";


type QType = "on" | "kun";

export default function KanjiPage() {
  return (
    <Suspense fallback={<Shell />}>
      <RunKey>
        <KanjiPageInner />
      </RunKey>
    </Suspense>
  );
}

function KanjiPageInner() {
  const mounted = useIsClient();

  const searchParams = useSearchParams();
  const mode = useStudyMode();
  const rankKey = mode === "rank" ? "kanji" as const : undefined;
  const { level } = useLevel("kanji");

  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const markKnown = useStore((s) => s.markKnown);
  const getBox = useStore((s) => s.getBox);
  const threshold = useStore((s) => s.settings.typingThresholdBox);
  const kanjiIds = useIdsAtLevel("kanji", useCardsStore((s) => s.kanjiIds), level);
  const kanjiById = useCardsStore((s) => s.kanjiById);
  const rating = ratingOf(useStore((s) => s.ratings), "kanji");
  const ratingTier = quantizeRating(rating);
  // 난이도를 골랐으면 그 레벨 한가운데를 겨눈다 — 내 레이팅과 멀다고 덜 나오면 안 된다.
  const target = level ? difficultyOfJlpt(level) : ratingTier;

  // Quiz: SRS-weighted shuffle. Study: plain random shuffle (stable per epoch).
  const [epoch, setEpoch] = useState(0);
  const [index, setIndex] = useState(0);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));

  const [weakIds, emptyWeak] = useWeakIds("kanji", kanjiIds);
  const resting = useRestingIds("kanji", epoch);
  const mixedDeck = useMemo(
    () =>
      weakIds
        ? shuffleIds(weakIds, seed + epoch * 7919)
        : adaptiveDeck({
            mode: "kanji",
            ids: withoutResting(kanjiIds, resting),
            seed: seed + epoch * 7919,
            rating: target,
            difficultyOf: (id) => jlptDifficulty(kanjiById.get(id)),
            freqOf: (id) => kanjiById.get(id)?.freq,
            getBox,
            states: useStore.getState().learningStates,
          }),
    // quantized, not raw rating: re-sample once the rating has actually moved.
    [weakIds, seed, epoch, kanjiIds, kanjiById, getBox, target, resting]
  );

  // 연습은 배운 카드부터
  const quizDeck = useStudiedFirst(mode === "quiz" && !weakIds, "kanji", mixedDeck, kanjiIds, seed + epoch);
  // 공부는 난이도순 고정, 마지막으로 본 카드부터
  const deck = useStudyDeck({
    subject: "kanji", study: mode === "study", ids: kanjiIds, level, only: weakIds, weak: searchParams.get("weak") === "1", resting,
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

  if (kanjiIds.length === 0) {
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
  const cardId = (mode === "study" ? studyAgain.dueId : null) ?? run.retryId ?? deck[index % deck.length] ?? kanjiIds[0];
  const card: KanjiCard | undefined = getKanji(cardId);
  if (!card) {
    return <Shell />;
  }

  return (
    <Shell>
      {emptyWeak && <WeakEmptyNotice />}
      {mode === "study" ? (
        <StudyCard
          key="study"
          body={<KanjiStudyBody key={card.id} card={card} />}
          grade={{ mode: "kanji", cardId: card.id, difficulty: jlptDifficulty(card) }}
          again={studyAgain.dueId === card.id}
          onJudged={(known) => studyAgain.judged(card.id, known, advance)}
          hideable
          position={index + 1}
          total={deck.length}
          onRestart={() => setIndex(0)}
          onPrev={retreat}
          onNext={advance}
        />
      ) : (
        <KanjiQuiz
          card={card}
          seed={seed + index + epoch * 977}
          answerMode={pickMode(getBox("kanji", card.id), threshold)}
          expected={expectedScore(ratingTier, jlptDifficulty(card))}
          onResolved={(wasCorrect, answerMode) => {
            if (!run.retrying) {
              review(
                "kanji",
                card.id,
                wasCorrect,
                answerMode,
                jlptDifficulty(card),
                undefined,
                undefined,
                rankKey,
              );
              recordQuizResult("kanji", wasCorrect);
            }
            run.record(card.id, wasCorrect, card.kanji, `${card.koreanMeaning} · ${card.onReadings[0] ?? card.kunReadings[0] ?? ""}`, undefined, `kanji:${card.id}`);
            if (!run.retrying) advance();
          }}
          // 새 카드·낮은 상자를 맞혔을 때만: 「이미 잘 알아요」 — review 대신 쉬게 하고 정답으로 센다.
          onKnown={
            rankKey || run.retrying || getBox("kanji", card.id) > 2
              ? undefined
              : () => {
                  markKnown("kanji", card.id);
                  recordQuizResult("kanji", true);
                  run.record(card.id, true, card.kanji, `${card.koreanMeaning} · ${card.onReadings[0] ?? card.kunReadings[0] ?? ""}`, undefined, `kanji:${card.id}`);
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
    <ModePageShell statKey="kanji" dueKey="kanji" title="漢字" afterHeader={<ShellTop />}>
      {children}
    </ModePageShell>
  );
}

function ShellTop() {
  return useStudyMode() === "rank" ? <RankStrip rankKey="kanji" /> : <SubjectLevelChips subject="kanji" />;
}

function EmptyState() {
  return (
    <EmptyCardsState
      label="한자 카드가 아직 없어요."
      hint="scripts/add-kanji.ts로 시드 필요"
    />
  );
}

function KanjiQuiz({
  card,
  seed,
  answerMode,
  expected,
  onResolved,
  onKnown,
}: {
  card: KanjiCard;
  seed: number;
  answerMode: "choice" | "typed";
  /** 이 카드를 맞힐 기대 확률 — 선지의 닮은 정도를 조절한다. */
  expected: number;
  onResolved: (correct: boolean, mode: "choice" | "typed") => void;
  /** 맞힌 뒤 「이미 잘 알아요 · 다시 안 보기」 (QuizCard onKnown) */
  onKnown?: () => void;
}) {
  const missExample = useKanjiMissExample(card);
  const allKanji = useCardsStore((st) => st.kanji);
  const kanjiById = useCardsStore((st) => st.kanjiById);
  const kanjiIds = useCardsStore((st) => st.kanjiIds);
  // 전에 고른 오답을 선지에 다시 올린다 (카드가 바뀔 때만 읽음).
  const prefer = useMemo(() => preferredFor(`kanji:${card.id}`), [card.id]);
  const qType: QType =
    card.onReadings.length > 0 && card.kunReadings.length > 0
      ? seed % 2 === 0
        ? "on"
        : "kun"
      : card.onReadings.length > 0
      ? "on"
      : "kun";

  const readings = qType === "on" ? card.onReadings : card.kunReadings;
  // 익숙한 카드(3단계 이상)는 넷 중 하나꼴로 반대 방향: 읽기를 보고 한자 고르기 (항상 4지선다).
  const box = useStore((s) => s.getBox("kanji", card.id));
  const fromReading = box >= 3 && readings.length > 0 && hashSeed(card.id, seed) % 4 === 0;
  // 2단계 이상이면 여섯 문제 중 하나꼴로 "부품 → 한자" (읽기 → 한자와 겹치지 않게).
  const fromParts =
    !fromReading && box >= 2 && partsOf(card.kanji).length > 0 && hashSeed(card.id, seed + 17) % 6 === 0
      ? generateKanjiFromPartsChoices(card, seed)
      : null;
  // 음독 문제 중 다섯에 하나꼴(2단계 이상)은 소리 계열 묶음: 「晴·青·清의 공통 음독은?」
  const fromSound =
    !fromReading && !fromParts && box >= 2 && qType === "on" && hashSeed(card.id, seed + 29) % 5 === 0
      ? generateSoundSeriesQuiz(card, kanjiById, kanjiIds, seed)
      : null;
  if (fromSound) {
    return (
      <QuizCard
        memoKey={`kanji:${card.id}`}
        missExample={missExample}
        question={
          <div lang="ja" className="text-[44px] leading-tight font-medium text-[color:var(--fg)] flex flex-wrap gap-x-4" style={{ fontFamily: "var(--font-jp-serif)" }}>
            {fromSound.kanji.map((k) => (
              <span key={k}>{k}</span>
            ))}
          </div>
        }
        subtitle="공통 음독은?"
        input={{ mode: "choice", choices: fromSound.choices, correct: fromSound.correct, choiceFontFamily: "var(--font-jp-sans)" }}
        explainChoice={(choice) => explainKanjiReadingChoice(allKanji, card, "on", choice)}
        back={<KanjiBack card={card} />}
        onResolved={(correct, wrongPick) => {
          settleConfusion(`kanji-s:${card.id}`, correct, wrongPick);
          onResolved(correct, "choice");
        }}
        minQuestionHeight={0}
      />
    );
  }
  if (fromParts) {
    return (
      <QuizCard
        memoKey={`kanji:${card.id}`}
        missExample={missExample}
        question={
          <div lang="ja" className="text-[44px] leading-tight font-medium text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-serif)" }}>
            {partsOf(card.kanji).join(" + ")}
          </div>
        }
        subtitle="이 부품으로 된 한자는?"
        input={{ mode: "choice", choices: fromParts.choices, correct: fromParts.correct, choiceFontFamily: "var(--font-jp-serif)" }}
        explainChoice={(choice) => {
          const ps = partsOf(choice);
          return ps.length ? (
            <>
              <span lang="ja" style={{ fontFamily: "var(--font-jp-serif)" }} className="text-[color:var(--fg)]">
                {choice} = {ps.join(" + ")}
              </span>
            </>
          ) : null;
        }}
        back={<KanjiBack card={card} />}
        onResolved={(correct, wrongPick) => {
          settleConfusion(`kanji-p:${card.id}`, correct, wrongPick);
          onResolved(correct, "choice");
        }}
        minQuestionHeight={0}
      />
    );
  }
  if (fromReading) {
    const { choices, correct } = generateKanjiFromReadingChoices(card, readings[0], seed);
    return (
      <QuizCard
        memoKey={`kanji:${card.id}`}
        missExample={missExample}
        question={
          <div className="flex items-baseline gap-3">
            <span className="text-caption tracking-label text-[color:var(--fg-faint)]" style={{ fontFamily: "var(--font-jp-serif)" }}>
              {qType === "on" ? "音 음독" : "訓 훈독"}
            </span>
            <span lang="ja" className="text-[44px] leading-tight font-medium text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
              {readings[0]}
            </span>
          </div>
        }
        subtitle="이 읽기의 한자는?"
        input={{ mode: "choice", choices, correct, choiceFontFamily: "var(--font-jp-serif)" }}
        explainChoice={(choice) => {
          // 고른 한자의 같은 종류 읽기 + 한국 훈음 — 비슷한 모양·소리를 구별하는 단서.
          const k = allKanji.find((x) => x.kanji === choice);
          if (!k) return null;
          const rs = (qType === "on" ? k.onReadings : k.kunReadings).slice(0, 3);
          return (
            <>
              <span lang="ja" style={{ fontFamily: "var(--font-jp-serif)" }} className="text-[color:var(--fg)]">{choice}</span>
              {rs.length > 0 && (
                <>
                  {" = "}
                  <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }} className="text-[color:var(--fg)]">{rs.join("・")}</span>
                </>
              )}
              {k.koreanMeaning && ` · ${k.koreanMeaning} ${k.koreanSound[0] ?? ""}`.trimEnd()}
            </>
          );
        }}
        back={<KanjiBack card={card} />}
        onResolved={(correct, wrongPick) => {
          settleConfusion(`kanji-r:${card.id}`, correct, wrongPick);
          onResolved(correct, "choice");
        }}
        minQuestionHeight={0}
      />
    );
  }
  const input =
    answerMode === "choice"
      ? (() => {
          const choices = generateKanjiChoices(card, qType, seed, expected, prefer);
          return {
            mode: "choice" as const,
            choices: choices.choices,
            correct: choices.correct,
          };
        })()
      : {
          mode: "typed" as const,
          lang: "ja" as const,
          // Pre-normalize to hiragana so comparison is deterministic.
          // Okurigana in kun readings (e.g., "たべ.る") keep dot form — strip for answer set.
          acceptableAnswers: readings.map((r) =>
            normalizeJapanese(r.replace(/[.．]/g, "")),
          ),
        };

  return (
    <QuizCard
      memoKey={`kanji:${card.id}`}
      missExample={missExample}
      question={
        <div
          className="text-hero leading-none font-semibold"
          style={{
            fontFamily: "var(--font-jp-serif)",
            letterSpacing: "-0.02em",
            color: "var(--fg)",
          }}
        >
          {card.kanji}
        </div>
      }
      subtitle={qType === "on" ? "음독은? (중국에서 온 한자음)" : "훈독은? (일본 고유어로 읽기)"}
      input={input}
      // 이 한자의 다른 종류 읽기면 짚어 주고 (음독 자리에 훈독), 아니면 그렇게 읽는 다른 한자 (최대 3자).
      explainChoice={(choice) => explainKanjiReadingChoice(allKanji, card, qType, choice)}
      back={<KanjiBack card={card} />}
      onResolved={(correct, wrongPick) => {
        settleConfusion(`kanji:${card.id}`, correct, wrongPick);
        onResolved(correct, answerMode);
      }}
      onKnown={
        onKnown &&
        (() => {
          settleConfusion(`kanji:${card.id}`, true);
          onKnown();
        })
      }
      minQuestionHeight={0}
    />
  );
}
