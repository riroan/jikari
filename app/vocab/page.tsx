"use client";

import { fitFontSize } from "@/lib/fit-text";
import { keepInView } from "@/components/FormChips";
import { MixedScript } from "@/components/MixedScript";
import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useIsClient } from "@/lib/use-is-client";
import { useSearchParams } from "next/navigation";
import { ModePageShell } from "@/components/ModePageShell";
import { QuizCard } from "@/components/QuizCard";
import { StudyCard } from "@/components/StudyCard";
import { EmptyCardsState } from "@/components/EmptyCardsState";
import { KeepReadings, RubyText } from "@/components/Furigana";
import { useVocabMissExample } from "@/lib/use-miss-example";
import { useStore } from "@/lib/store";
import { WeakEmptyNotice, WeakKey } from "@/components/WeakKey";
import { useWeakIds } from "@/lib/use-weak-ids";
import { SessionSummary } from "@/components/SessionSummary";
import { useQuizRun } from "@/lib/use-quiz-run";
import { useStudyAgain } from "@/lib/use-study-again";
import { explainVocabChoice } from "@/components/explain-vocab-choice";
import { VOCAB_POS, VOCAB_POS_LABEL, isVocabPos, matchesPos, type VocabPos } from "@/lib/vocab-pos";
import { generateDictionaryFormQuiz, hashSeed, generateVocabReadingChoices, generateVocabChoices, getVocab, pickVocabDirection, type VocabDirection } from "@/lib/data";
import { useCardsStore } from "@/lib/cards-store";
import { shuffleIds, weightedShuffleIds } from "@/lib/deck";
import { INITIAL_RATING, expectedScore, jlptDifficulty, quantizeRating } from "@/lib/rating";
import { knownKanjiDifficulty, useKnownKanji } from "@/lib/known-kanji";
import { pickMode, withoutResting } from "@/lib/srs";
import { useRestingIds } from "@/lib/use-resting";
import { preferredFor, settleConfusion } from "@/lib/confusion";
import type { VocabCard } from "@/lib/types";
import { VocabStudyBody } from "@/components/VocabStudyBody";

type StudyMode = "study" | "quiz";

export default function VocabPage() {
  return (
    <Suspense fallback={<Shell />}>
      <WeakKey>
        <VocabPageInner />
      </WeakKey>
    </Suspense>
  );
}

function VocabPageInner() {
  const mounted = useIsClient();

  const searchParams = useSearchParams();
  const mode: StudyMode = searchParams.get("mode") === "study" ? "study" : "quiz";

  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const markKnown = useStore((s) => s.markKnown);
  const getBox = useStore((s) => s.getBox);
  const threshold = useStore((s) => s.settings.typingThresholdBox);
  const allVocabIds = useCardsStore((s) => s.vocabIds);
  const vocabById = useCardsStore((s) => s.vocabById);
  // 품사 필터 (?pos=verb 등). 카드의 verbGroup/adjGroup으로만 나눈다.
  const posParam = searchParams.get("pos");
  const pos: VocabPos = isVocabPos(posParam) ? posParam : "all";
  // 레벨 고르기는 공부 모드에서만 — 퀴즈는 실력 띠(rating)로 이미 난이도를 맞춘다.
  const level = mode === "study" ? parseLevel(searchParams.get("lv")) : null;
  const vocabIds = useMemo(
    () => (pos === "all" && !level ? allVocabIds : allVocabIds.filter((id) => {
      const c = vocabById.get(id);
      return !!c && (pos === "all" || matchesPos(c, pos)) && (!level || c.jlptLevel === level);
    })),
    [allVocabIds, vocabById, pos, level],
  );
  const rating = useStore((s) => s.ratings.vocab ?? INITIAL_RATING);
  const ratingTier = quantizeRating(rating);
  const known = useKnownKanji();

  const [epoch, setEpoch] = useState(0);
  const [index, setIndex] = useState(0);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));

  const [weakIds, emptyWeak] = useWeakIds("vocab", vocabIds);
  const resting = useRestingIds("vocab", epoch);
  const deck = useMemo(
    () =>
      weakIds
        ? shuffleIds(weakIds, seed + epoch * 7919)
        : mode === "study"
        ? // 처음 보는 사람이 さっぱり·懇親会부터 만나지 않게: 쉬운 레벨(N5)부터, 같은 레벨 안에서만 섞는다.
          // 같은 레벨 안에서는 이미 아는 한자로 된 단어가 먼저.
          shuffleIds(withoutResting(vocabIds, resting), seed + epoch * 7919).sort((a, b) => {
            const d = (id: string) => {
              const c = vocabById.get(id);
              return knownKanjiDifficulty(jlptDifficulty(c), c?.word ?? "", known);
            };
            return d(a) - d(b);
          })
        : weightedShuffleIds(
            withoutResting(vocabIds, resting),
            (id) => getBox("vocab", id),
            seed + epoch * 7919,
            {
              difficultyOf: (id) => {
                const c = vocabById.get(id);
                return knownKanjiDifficulty(jlptDifficulty(c), c?.word ?? "", known);
              },
              rating: ratingTier,
            },
          ),
    // ratingTier, not rating: re-sample once the rating has actually moved.
    [weakIds, mode, seed, epoch, vocabIds, getBox, vocabById, ratingTier, known, resting]
  );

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

  if (vocabIds.length === 0) {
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
  const cardId = (mode === "study" ? studyAgain.dueId : null) ?? run.retryId ?? deck[index % deck.length] ?? vocabIds[0];
  const card: VocabCard | undefined = getVocab(cardId);
  if (!card) {
    return <Shell />;
  }

  return (
    <Shell>
      {emptyWeak && <WeakEmptyNotice />}
      {mode === "study" ? (
        <StudyCard
          body={<VocabStudyBody key={card.id} card={card} />}
          speak={card.reading}
          grade={{ mode: "vocab", cardId: card.id, difficulty: jlptDifficulty(card) }}
          hideable
          again={studyAgain.dueId === card.id}
          onJudged={(known) => studyAgain.judged(card.id, known, advance)}
          position={index + 1}
          total={deck.length}
          onPrev={retreat}
          onNext={advance}
        />
      ) : (
        <VocabQuiz
          card={card}
          seed={seed + index + epoch * 977}
          answerMode={pickMode(getBox("vocab", card.id), threshold)}
          direction={pickVocabDirection(card, getBox("vocab", card.id), epoch)}
          box={getBox("vocab", card.id)}
          expected={expectedScore(ratingTier, jlptDifficulty(card))}
          onResolved={(wasCorrect, answerMode) => {
            if (!run.retrying) {
              review(
                "vocab",
                card.id,
                wasCorrect,
                answerMode,
                jlptDifficulty(card),
              );
              recordQuizResult("vocab", wasCorrect);
            }
            run.record(card.id, wasCorrect, card.word, card.koreanMeanings[0] ?? "", card.reading, `vocab:${card.id}`);
            if (!run.retrying) advance();
          }}
          // 새 카드·낮은 상자를 맞혔을 때만: 「이미 잘 알아요」 — review 대신 쉬게 하고 정답으로 센다.
          onKnown={
            run.retrying || getBox("vocab", card.id) > 2
              ? undefined
              : () => {
                  markKnown("vocab", card.id);
                  recordQuizResult("vocab", true);
                  run.record(card.id, true, card.word, card.koreanMeanings[0] ?? "", card.reading, `vocab:${card.id}`);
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
    <ModePageShell statKey="vocab" dueKey="vocab" title="単語" afterHeader={<><PosChips /><LevelChips /></>}>
      {children}
    </ModePageShell>
  );
}

/** 품사 칩: 같은 모드(공부/퀴즈)와 약점 덱 설정은 유지한 채 ?pos=만 바꾼다. */
function PosChips() {
  const searchParams = useSearchParams();
  const vocab = useCardsStore((s) => s.vocab);
  const posParam = searchParams.get("pos");
  const active: VocabPos = isVocabPos(posParam) ? posParam : "all";
  const counts = useMemo(() => {
    const out = {} as Record<VocabPos, number>;
    for (const p of VOCAB_POS) out[p] = vocab.filter((c) => matchesPos(c, p)).length;
    return out;
  }, [vocab]);
  const hrefFor = (p: VocabPos) => {
    const q = new URLSearchParams(searchParams.toString());
    if (p === "all") q.delete("pos");
    else q.set("pos", p);
    const qs = q.toString();
    return qs ? `/vocab?${qs}` : "/vocab";
  };
  return (
    <nav aria-label="품사" className="-mt-2.5 mb-4 -mx-6 px-6 py-0.5 flex gap-1.5 overflow-x-auto [scrollbar-width:none] md:mx-0 md:px-0 md:flex-wrap md:overflow-visible">
      {VOCAB_POS.map((p) => (
        <Link
          key={p}
          href={hrefFor(p)}
          replace
          aria-current={active === p ? "true" : undefined}
          ref={active === p && p !== "all" ? keepInView : undefined}
          className={`hit-44 shrink-0 whitespace-nowrap inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-sm border text-caption transition-colors ${
            active === p
              ? "border-[color:var(--fg)] text-[color:var(--fg)]"
              : "border-[color:var(--line)] text-[color:var(--fg-faint)] hover:text-[color:var(--fg-soft)]"
          }`}
        >
          {/^[いな]/.test(VOCAB_POS_LABEL[p]) ? (
            // い/な는 가나라 Noto Sans JP, 나머지 한국어는 기본 글꼴
            <span>
              <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
                {VOCAB_POS_LABEL[p][0]}
              </span>
              {VOCAB_POS_LABEL[p].slice(1)}
            </span>
          ) : (
            VOCAB_POS_LABEL[p]
          )}
          <span className="tabular-nums text-tiny">{counts[p]}</span>
        </Link>
      ))}
    </nav>
  );
}

const LEVELS = [5, 4, 3, 2, 1] as const;
type Level = (typeof LEVELS)[number];
function parseLevel(v: string | null): Level | null {
  const n = Number(v);
  return (LEVELS as readonly number[]).includes(n) ? (n as Level) : null;
}

/** 레벨 칩 (?lv=5 …): 품사 칩과 같은 모양. N5가 가장 쉽다. */
function LevelChips() {
  const searchParams = useSearchParams();
  const vocab = useCardsStore((s) => s.vocab);
  const active = parseLevel(searchParams.get("lv"));
  const counts = useMemo(() => {
    const out = new Map<number, number>();
    for (const c of vocab) out.set(c.jlptLevel, (out.get(c.jlptLevel) ?? 0) + 1);
    return out;
  }, [vocab]);
  if (searchParams.get("mode") !== "study") return null;
  const hrefFor = (lv: Level | null) => {
    const q = new URLSearchParams(searchParams.toString());
    if (lv) q.set("lv", String(lv));
    else q.delete("lv");
    const qs = q.toString();
    return qs ? `/vocab?${qs}` : "/vocab";
  };
  return (
    <nav aria-label="레벨 (N5가 가장 쉬워요)" className="-mt-2 mb-4 -mx-6 px-6 py-0.5 flex gap-1.5 overflow-x-auto [scrollbar-width:none] md:mx-0 md:px-0 md:flex-wrap md:overflow-visible">
      {([null, ...LEVELS] as const).map((lv) => (
        <Link
          key={lv ?? "all"}
          href={hrefFor(lv)}
          replace
          aria-current={active === lv ? "true" : undefined}
          ref={active === lv && lv !== null ? keepInView : undefined}
          className={`hit-44 shrink-0 whitespace-nowrap inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-sm border text-caption transition-colors ${
            active === lv
              ? "border-[color:var(--fg)] text-[color:var(--fg)]"
              : "border-[color:var(--line)] text-[color:var(--fg-faint)] hover:text-[color:var(--fg-soft)]"
          }`}
        >
          {lv ? `N${lv}` : "모든 레벨"}
          {lv && <span className="tabular-nums text-tiny">{counts.get(lv) ?? 0}</span>}
        </Link>
      ))}
    </nav>
  );
}

function EmptyState() {
  return (
    <EmptyCardsState
      label="단어 카드가 아직 없어요."
      hint="scripts/add-vocab.ts로 시드 필요"
    />
  );
}

function VocabQuiz({
  card,
  seed,
  answerMode,
  direction,
  expected,
  box = 1,
  onResolved,
  onKnown,
}: {
  card: VocabCard;
  seed: number;
  answerMode: "choice" | "typed";
  direction: VocabDirection;
  /** 이 카드를 맞힐 기대 확률 — 선지의 닮은 정도를 조절한다. */
  expected: number;
  /** 지금 상자 — 익숙한 동사(3+)에만 활용형 → 원형 문제를 섞는다. */
  box?: number;
  onResolved: (correct: boolean, mode: "choice" | "typed") => void;
  /** 맞힌 뒤 「이미 잘 알아요 · 다시 안 보기」 (QuizCard onKnown) */
  onKnown?: () => void;
}) {
  const missExample = useVocabMissExample(card);
  const allVocab = useCardsStore((s) => s.vocab);
  // 전에 고른 오답을 선지에 다시 올린다 (카드가 바뀔 때만 읽음).
  const prefer = useMemo(() => preferredFor(`vocab:${card.id}`), [card.id]);
  const input =
    answerMode === "choice"
      ? (() => {
          if (direction === "reading") {
            const r = generateVocabReadingChoices(card, seed, expected);
            return {
              mode: "choice" as const,
              choices: r.choices,
              correct: r.correct,
              choiceFontFamily: "var(--font-jp-sans)",
            };
          }
          const choices = generateVocabChoices(card, direction, seed, expected, prefer);
          return {
            mode: "choice" as const,
            choices: choices.choices,
            correct: choices.correct,
            choiceFontFamily:
              direction === "recall"
                ? "var(--font-jp-sans)"
                : "var(--font-kr-sans)",
          };
        })()
      : direction === "reading"
        ? {
            mode: "typed" as const,
            lang: "ja" as const,
            acceptableAnswers: [card.reading],
          }
      : direction === "recall"
        ? {
            mode: "typed" as const,
            lang: "ja" as const,
            // KR → JP 타이핑: 한자형과 가나형 모두 허용 (동일하면 dedupe).
            acceptableAnswers: Array.from(new Set([card.word, card.reading])),
          }
        : {
            mode: "typed" as const,
            lang: "ko" as const,
            acceptableAnswers: card.koreanMeanings,
          };

  // 익숙한 동사·형용사는 가끔 「行った → 行く」로 — 활용된 꼴을 원형으로 되돌리는 연습
  const dict =
    answerMode === "choice" && box >= 3 && hashSeed(card.id, seed + 31) % 5 === 0
      ? generateDictionaryFormQuiz(card, seed)
      : null;
  if (dict) {
    return (
      <QuizCard
        memoKey={`vocab:${card.id}`}
        explainChoice={(choice) => explainVocabChoice(allVocab, card, "recall", choice)}
        speak={dict.shownReading}
        question={
          <div>
            <div style={{ containerType: "inline-size" }}>
              <div
                lang="ja"
                className="leading-tight font-semibold"
                style={{ fontSize: fitFontSize(44, dict.shown, 28), fontFamily: "var(--font-jp-serif)", letterSpacing: "-0.02em", color: "var(--fg)" }}
              >
                {dict.shown}
              </div>
            </div>
            <div lang="ja" className="mt-1 text-meta text-[color:var(--fg-faint)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
              {dict.shownReading}
            </div>
          </div>
        }
        subtitle={<>원형은? · <MixedScript text={dict.formLabel} /></>}
        input={{ mode: "choice", choices: dict.choices, correct: dict.correct, choiceFontFamily: "var(--font-jp-sans)" }}
        onResolved={(correct, wrongPick) => {
          settleConfusion(`vocab:${card.id}`, correct, wrongPick);
          onResolved(correct, "choice");
        }}
        minQuestionHeight={0}
      />
    );
  }

  return (
    <QuizCard
      memoKey={`vocab:${card.id}`}
      missExample={missExample}
      explainChoice={(choice) => explainVocabChoice(allVocab, card, direction, choice)}
      speak={card.reading}
      question={
        direction === "reading" ? (
          <VocabReadingQuestion card={card} />
        ) : direction === "recall" ? (
          <VocabRecallQuestion card={card} />
        ) : (
          <VocabRecognitionQuestion card={card} />
        )
      }
      subtitle={
        direction === "reading" ? "읽는 법은?" : direction === "recall" ? "어떤 단어?" : "의미는?"
      }
      input={input}
      onResolved={(correct, wrongPick) => {
        settleConfusion(`vocab:${card.id}`, correct, wrongPick);
        onResolved(correct, answerMode);
      }}
      onKnown={
        onKnown &&
        (() => {
          settleConfusion(`vocab:${card.id}`, true);
          onKnown();
        })
      }
      minQuestionHeight={0}
    />
  );
}

/** 후리가나 설정과 상관없이 읽기를 가린다 — 읽기가 곧 정답이다. */
function VocabReadingQuestion({ card }: { card: VocabCard }) {
  return (
    <div style={{ containerType: "inline-size" }}>
      <div
        lang="ja"
        className="leading-tight font-semibold mb-2"
        style={{
          fontSize: fitFontSize(56, card.word, 28),
          fontFamily: "var(--font-jp-serif)",
          letterSpacing: "-0.02em",
          color: "var(--fg)",
        }}
      >
        {card.word}
      </div>
    </div>
  );
}

function VocabRecognitionQuestion({ card }: { card: VocabCard }) {
  return (
    <div>
      <div style={{ containerType: "inline-size" }}>
        <div
          className="leading-tight font-semibold mb-2"
          style={{
            fontSize: fitFontSize(56, card.word, 28),
            fontFamily: "var(--font-jp-serif)",
            letterSpacing: "-0.02em",
            color: "var(--fg)",
          }}
        >
          {card.ruby ? <KeepReadings><RubyText text={card.ruby} /></KeepReadings> : card.word}
        </div>
      </div>
      {!card.ruby && card.reading !== card.word && (
        <div
          className="text-[16px] text-[color:var(--fg-faint)]"
          style={{ fontFamily: "var(--font-jp-sans)" }}
        >
          {card.reading}
        </div>
      )}
    </div>
  );
}

function VocabRecallQuestion({ card }: { card: VocabCard }) {
  return (
    <div
      className="text-[32px] leading-snug font-medium text-[color:var(--fg)] break-keep [overflow-wrap:anywhere]"
      style={{ letterSpacing: "-0.01em" }}
    >
      {card.koreanMeanings.join(", ")}
    </div>
  );
}
