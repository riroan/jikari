"use client";

import { Suspense, useMemo, useState } from "react";
import { useIsClient } from "@/lib/use-is-client";
import { useSearchParams } from "next/navigation";
import { KanjiStrokes } from "@/components/KanjiStrokes";
import { KanjiBack, KanjiPartsRow, WordPager } from "@/components/KanjiBack";
import { ModePageShell } from "@/components/ModePageShell";
import { QuizCard } from "@/components/QuizCard";
import { StudyCard } from "@/components/StudyCard";
import { EmptyCardsState } from "@/components/EmptyCardsState";
import { useStore } from "@/lib/store";
import { WeakEmptyNotice, WeakKey } from "@/components/WeakKey";
import { useWeakIds } from "@/lib/use-weak-ids";
import { SessionSummary } from "@/components/SessionSummary";
import { useQuizRun } from "@/lib/use-quiz-run";
import { useStudyAgain } from "@/lib/use-study-again";
import { SinoKoreanHint } from "@/components/SinoKoreanHint";
import { generateKanjiChoices, generateKanjiFromPartsChoices, generateKanjiFromReadingChoices, getKanji, hashSeed } from "@/lib/data";
import { useCardsStore } from "@/lib/cards-store";
import { shuffleIds, weightedShuffleIds } from "@/lib/deck";
import { INITIAL_RATING, expectedScore, jlptDifficulty, quantizeRating } from "@/lib/rating";
import { pickMode, withoutResting } from "@/lib/srs";
import { useRestingIds } from "@/lib/use-resting";
import { preferredFor, settleConfusion } from "@/lib/confusion";
import { normalizeJapanese } from "@/lib/normalize";
import { explainKanjiReadingChoice } from "@/components/explain-kanji-reading";
import { wordsWithKanji } from "@/lib/kanji-words";
import { useKanjiMissExample } from "@/lib/use-miss-example";
import type { KanjiCard } from "@/lib/types";
import { splitOkurigana } from "@/lib/joyo";
import { partsOf } from "@/lib/kanji-parts";
import { generateSoundSeriesQuiz } from "@/lib/sound-quiz";
import { speak } from "@/lib/tts";

type StudyMode = "study" | "quiz";

type QType = "on" | "kun";

export default function KanjiPage() {
  return (
    <Suspense fallback={<Shell />}>
      <WeakKey>
        <KanjiPageInner />
      </WeakKey>
    </Suspense>
  );
}

function KanjiPageInner() {
  const mounted = useIsClient();

  const searchParams = useSearchParams();
  const mode: StudyMode = searchParams.get("mode") === "study" ? "study" : "quiz";

  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const markKnown = useStore((s) => s.markKnown);
  const getBox = useStore((s) => s.getBox);
  const threshold = useStore((s) => s.settings.typingThresholdBox);
  const kanjiIds = useCardsStore((s) => s.kanjiIds);
  const kanjiById = useCardsStore((s) => s.kanjiById);
  const rating = useStore((s) => s.ratings.kanji ?? INITIAL_RATING);
  const ratingTier = quantizeRating(rating);

  // Quiz: SRS-weighted shuffle. Study: plain random shuffle (stable per epoch).
  const [epoch, setEpoch] = useState(0);
  const [index, setIndex] = useState(0);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));

  const [weakIds, emptyWeak] = useWeakIds("kanji", kanjiIds);
  const resting = useRestingIds("kanji", epoch);
  const deck = useMemo(
    () =>
      weakIds
        ? shuffleIds(weakIds, seed + epoch * 7919)
        : mode === "study"
        ? shuffleIds(withoutResting(kanjiIds, resting), seed + epoch * 7919)
        : weightedShuffleIds(
            withoutResting(kanjiIds, resting),
            (id) => getBox("kanji", id),
            seed + epoch * 7919,
            {
              difficultyOf: (id) => jlptDifficulty(kanjiById.get(id)),
              rating: ratingTier,
            },
          ),
    // ratingTier, not rating: re-sample once the rating has actually moved.
    [weakIds, mode, seed, epoch, kanjiIds, kanjiById, getBox, ratingTier, resting]
  );

  const run = useQuizRun(deck.length);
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
              );
              recordQuizResult("kanji", wasCorrect);
            }
            run.record(card.id, wasCorrect, card.kanji, `${card.koreanMeaning} · ${card.onReadings[0] ?? card.kunReadings[0] ?? ""}`, undefined, `kanji:${card.id}`);
            if (!run.retrying) advance();
          }}
          // 새 카드·낮은 상자를 맞혔을 때만: 「이미 잘 알아요」 — review 대신 쉬게 하고 정답으로 센다.
          onKnown={
            run.retrying || getBox("kanji", card.id) > 2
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
    <ModePageShell statKey="kanji" dueKey="kanji" title="漢字">
      {children}
    </ModePageShell>
  );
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
      subtitle={qType === "on" ? "音読み · 음독 (중국에서 온 한자음)" : "訓読み · 훈독 (일본 고유어로 읽기)"}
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
      minQuestionHeight={320}
    />
  );
}

function KanjiStudyBody({ card }: { card: KanjiCard }) {
  // 공부 화면: 큰 한자 → 훈음 → 음독/훈독 칩 → 예시 단어(3개씩 넘김). 답에 해당하는 곳은
  // data-answer로 표시해 "답 가리기"(StudyCard)에서 흐려진다.
  const vocab = useCardsStore((s) => s.vocab);
  const words = wordsWithKanji(card.kanji, vocab, 30);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-1 pt-2">
        <div
          lang="ja"
          className="text-[96px] leading-none font-semibold text-[color:var(--fg)]"
          style={{ fontFamily: "var(--font-jp-serif)" }}
        >
          {card.kanji}
        </div>
        <div data-answer className="mt-2 text-body text-[color:var(--fg-soft)]">
          {card.koreanMeaning} {card.koreanSound.join("·")}
        </div>
      </div>
      <div data-answer className="flex flex-col gap-2">
        <ReadingChips label="음독" kanji={card.kanji} readings={card.onReadings} />
        <ReadingChips label="훈독" kanji={card.kanji} readings={card.kunReadings} okurigana />
        <SinoKoreanHint koreanSound={card.koreanSound} onReadings={card.onReadings} />
      </div>
      <KanjiPartsRow kanji={card.kanji} />
      <KanjiStrokes kanji={card.kanji} />
      {words.length > 0 && <WordPager words={words} />}
    </div>
  );
}

/** 음독/훈독 한 줄: 작은 라벨 칩 + 읽기. 훈독의 오쿠리가나(かた「る」)는 흐리게. */
function ReadingChips({
  label,
  kanji,
  readings,
  okurigana = false,
}: {
  label: string;
  kanji: string;
  readings: readonly string[];
  okurigana?: boolean;
}) {
  if (readings.length === 0) return null;
  return (
    <div className="flex items-baseline gap-3">
      <span className="shrink-0 px-1.5 py-0.5 rounded-sm border border-[color:var(--line)] bg-[color:var(--bg-deep)] text-tiny text-[color:var(--fg-faint)]">
        {label}
      </span>
      <span lang="ja" className="text-body text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
        {readings.map((r, i) => {
          const [stem, okuri] = okurigana ? splitOkurigana(kanji, r) : [r, ""];
          return (
            <span key={r}>
              {i > 0 && <span className="text-[color:var(--fg-faint)]">, </span>}
              {/* 누르면 그 읽기를 들려준다 */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speak(r);
                }}
                aria-label={`${r} 발음 듣기`}
                className="hit-44 min-h-[32px] underline decoration-[color:var(--line)] decoration-dotted underline-offset-4 hover:decoration-[color:var(--fg-soft)]"
              >
                {stem}
                {okuri && <span className="text-[color:var(--fg-faint)]">{okuri}</span>}
              </button>
            </span>
          );
        })}
      </span>
    </div>
  );
}
