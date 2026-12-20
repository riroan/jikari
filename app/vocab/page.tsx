"use client";

import { fitFontSize } from "@/lib/fit-text";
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
import { SpeakButton } from "@/components/SpeakButton";
import { findExamples, getExampleIndex } from "@/lib/examples";
import { useVocabMissExample } from "@/lib/use-miss-example";
import { useStore } from "@/lib/store";
import { WeakEmptyNotice, WeakKey } from "@/components/WeakKey";
import { useWeakIds } from "@/lib/use-weak-ids";
import { SessionSummary } from "@/components/SessionSummary";
import { useQuizRun } from "@/lib/use-quiz-run";
import { useStudyAgain } from "@/lib/use-study-again";
import { koreanReadingOfWord } from "@/lib/sino-korean";
import { relatedByKanji } from "@/lib/kanji-words";
import { counterIrregulars } from "@/lib/counter-reading";
import { particleFrame, verbPairsOf } from "@/lib/verb-pairs";
import { homophonesOf } from "@/lib/homophones";
import { explainVocabChoice } from "@/components/explain-vocab-choice";
import { VOCAB_POS, VOCAB_POS_LABEL, isVocabPos, matchesPos, type VocabPos } from "@/lib/vocab-pos";
import {
  generateDictionaryFormQuiz,
  hashSeed,
  generateVocabReadingChoices,
  generateVocabChoices,
  getVocab,
  pickVocabDirection,
  type VocabDirection,
} from "@/lib/data";
import { conjugate } from "@/lib/conjugation";
import { conjugateAdj } from "@/lib/adjective";
import { useCardsStore } from "@/lib/cards-store";
import { CompoundLine } from "@/components/CompoundLine";
import { WordInPassages } from "@/components/WordInPassages";
import { ConfusableNote } from "@/components/ConfusableNote";
import { shuffleIds, weightedShuffleIds } from "@/lib/deck";
import { INITIAL_RATING, expectedScore, jlptDifficulty, quantizeRating } from "@/lib/rating";
import { knownKanjiDifficulty, useKnownKanji } from "@/lib/known-kanji";
import { pickMode, withoutResting } from "@/lib/srs";
import { useRestingIds } from "@/lib/use-resting";
import { preferredFor, settleConfusion } from "@/lib/confusion";
import type { VocabCard } from "@/lib/types";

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
    <nav aria-label="품사" className="-mt-2 mb-5 flex flex-wrap gap-1.5">
      {VOCAB_POS.map((p) => (
        <Link
          key={p}
          href={hrefFor(p)}
          replace
          aria-current={active === p ? "true" : undefined}
          className={`hit-44 inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-sm border text-caption transition-colors ${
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
    <nav aria-label="레벨 (N5가 가장 쉬워요)" className="-mt-3 mb-5 flex flex-wrap gap-1.5">
      {([null, ...LEVELS] as const).map((lv) => (
        <Link
          key={lv ?? "all"}
          href={hrefFor(lv)}
          replace
          aria-current={active === lv ? "true" : undefined}
          className={`hit-44 inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-sm border text-caption transition-colors ${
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

function VocabStudyBody({ card }: { card: VocabCard }) {
  const kanjiById = useCardsStore((st) => st.kanjiById);
  // 뜻과 똑같으면(病院 → 병원) 같은 말을 두 번 쓰는 셈이라 숨긴다.
  const koreanReadingRaw = koreanReadingOfWord(card.word, kanjiById);
  // 단어 안의 한자마다 훈음 (중복 글자는 한 번만)
  const kanjiGloss = [...new Set([...card.word])]
    .map((ch) => {
      const k = kanjiById.get(ch);
      return k ? { ch, gloss: `${k.koreanMeaning} ${k.koreanSound[0] ?? ""}`.trim() } : null;
    })
    .filter((g): g is { ch: string; gloss: string } => g !== null);
  const koreanReading =
    koreanReadingRaw && !card.koreanMeanings.some((m) => m.replace(/\s/g, "") === koreanReadingRaw) ? koreanReadingRaw : null;
  const basicForms = basicFormsOf(card);
  const vocab = useCardsStore((s) => s.vocab);
  const pairs = useMemo(() => verbPairsOf(card, vocab), [card, vocab]);
  const homophones = useMemo(() => homophonesOf(card, vocab), [card, vocab]);
  const counter = counterIrregulars(card.word);
  const related = useMemo(
    () => relatedByKanji(card, vocab).filter((w) => !pairs.includes(w) && !homophones.some((h) => h.word === w.word)),
    [card, vocab, pairs, homophones],
  );
  const sentences = useCardsStore((s) => s.sentences);
  const expressions = useCardsStore((s) => s.expressions);
  const examples = useMemo(
    () => findExamples(card, getExampleIndex(sentences, expressions)),
    [card, sentences, expressions],
  );
  return (
    <div className="flex flex-col gap-6">
      <VocabBack card={card} />
      {koreanReading && (
        // 한자어의 한국 한자음 — 학생 ↔ がくせい처럼 소리 대응을 잡는 단서
        <div data-answer className="-mt-3 flex items-baseline gap-2.5">
          <span
            className="text-xs font-semibold tracking-[0.1em] text-[color:var(--accent-korean)]"
            style={{ fontFamily: "var(--font-jp-serif)" }}
          >
            韓
          </span>
          <span className="text-small text-[color:var(--fg-soft)]">{koreanReading}</span>
        </div>
      )}
      {kanjiGloss.length > 0 && (
        // 글자별 한자 훈음 (病 병 병 · 院 집 원) — 단어 뜻을 한자로 쪼개 보는 단서
        <div data-answer className="-mt-2 flex flex-wrap gap-x-3 gap-y-1 text-caption text-[color:var(--fg-soft)]">
          {kanjiGloss.map((g) => (
            <span key={g.ch} className="inline-flex items-baseline gap-1">
              {/* 누르면 그 한자로 검색 (한자 카드·그 한자를 쓰는 단어) */}
              <Link
                href={`/search?q=${encodeURIComponent(g.ch)}`}
                onClick={(e) => e.stopPropagation()}
                lang="ja"
                className="text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4"
                style={{ fontFamily: "var(--font-jp-serif)" }}
              >
                {g.ch}
              </Link>
              <span>{g.gloss}</span>
            </span>
          ))}
        </div>
      )}
      {basicForms.length > 0 && (
        // 동사·형용사의 기본 활용 — 단어를 외울 때 꼴이 바뀌는 모습도 함께 본다
        <div className="-mt-2 flex items-baseline gap-2.5 text-caption">
          <span className="shrink-0 text-[color:var(--fg-faint)]">활용</span>
          <span lang="ja" className="flex flex-wrap gap-x-1 text-[color:var(--fg-soft)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {basicForms.map((f, i) => (
              <span key={f} className="whitespace-nowrap">
                {f}
                {i < basicForms.length - 1 && <span className="text-[color:var(--fg-faint)]"> ·</span>}
              </span>
            ))}
          </span>
        </div>
      )}
      {pairs.length > 0 && (
        // 자동사·타동사 짝 (閉まる ↔ 閉める) — 한국어로는 한 단어라 헷갈리기 쉬워 나란히 본다
        <div className="-mt-2 flex items-baseline gap-2.5 text-caption">
          <span className="shrink-0 text-[color:var(--fg-faint)]">짝 동사</span>
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {pairs.map((w) => (
              <span key={w.id} className="inline-flex items-baseline gap-1 whitespace-nowrap">
                {/* 타동사는 〜を, 자동사는 〜が — 짝 안에서 무엇을 쓰는지가 요점 (窓が開く / 窓を開ける) */}
                {particleFrame(w, card) && (
                  <span lang="ja" className="text-[color:var(--fg-faint)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                    {particleFrame(w, card)}
                  </span>
                )}
                <Link
                  href={`/search?q=${encodeURIComponent(w.word)}`}
                  onClick={(e) => e.stopPropagation()}
                  lang="ja"
                  className="text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4"
                  style={{ fontFamily: "var(--font-jp-serif)" }}
                >
                  {w.word}
                </Link>
                <span data-answer className="text-[color:var(--fg-soft)]">{w.koreanMeanings[0]}</span>
              </span>
            ))}
            {particleFrame(card, pairs[0]) && (
              <span className="whitespace-nowrap text-[color:var(--fg-faint)]">
                이 말은{" "}
                <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
                  {particleFrame(card, pairs[0])}
                </span>
              </span>
            )}
          </span>
        </div>
      )}
      {homophones.length > 0 && (
        // 같은 소리 다른 단어 (暑い · 熱い · 厚い) — 들어서는 못 가르고 쓸 때는 한자를 골라야 한다
        <div className="-mt-2 flex items-baseline gap-2.5 text-caption" data-testid="homophones">
          <span className="shrink-0 text-[color:var(--fg-faint)]">같은 소리</span>
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {homophones.map((w) => (
              <span key={w.id} className="inline-flex items-baseline gap-1 whitespace-nowrap">
                <Link
                  href={`/search?q=${encodeURIComponent(w.word)}`}
                  onClick={(e) => e.stopPropagation()}
                  lang="ja"
                  className="text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4"
                  style={{ fontFamily: "var(--font-jp-serif)" }}
                >
                  {w.word}
                </Link>
                <span data-answer className="text-[color:var(--fg-soft)]">{w.koreanMeanings[0]}</span>
              </span>
            ))}
          </span>
        </div>
      )}
      {counter && (
        // 조수사는 1~10 중 소리가 바뀌는 수만 외우면 된다 (本: いっぽん · さんぼん · ろっぽん …)
        <div data-answer className="-mt-2 flex items-baseline gap-2.5 text-caption">
          <span className="shrink-0 text-[color:var(--fg-faint)]">
            조수사{" "}
            <span lang="ja" style={{ fontFamily: "var(--font-jp-serif)" }}>
              {counter.counter}
            </span>
          </span>
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {counter.items.map(({ n, reading }) => (
              <span key={n} className="inline-flex items-baseline gap-1 whitespace-nowrap">
                <span className="tabular-nums text-[color:var(--fg-faint)]">{n}</span>
                <span lang="ja" className="text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                  {reading}
                </span>
              </span>
            ))}
          </span>
        </div>
      )}
      {related.length > 0 && (
        // 같은 한자를 쓰는 다른 단어 — 아는 단어에 걸어 기억한다. 누르면 그 단어를 검색으로 본다.
        <div className="-mt-2 flex items-baseline gap-2.5 text-caption">
          <span className="shrink-0 text-[color:var(--fg-faint)]">같은 한자</span>
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {related.map((w) => (
              <span key={w.id} className="inline-flex items-baseline gap-1 whitespace-nowrap">
                <Link
                  href={`/search?q=${encodeURIComponent(w.word)}`}
                  onClick={(e) => e.stopPropagation()}
                  lang="ja"
                  className="text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4"
                  style={{ fontFamily: "var(--font-jp-serif)" }}
                >
                  {w.word}
                </Link>
                <span data-answer className="text-[color:var(--fg-soft)]">{w.koreanMeanings[0]}</span>
              </span>
            ))}
          </span>
        </div>
      )}
      {examples.length > 0 && (
        <ul className="border-t border-[color:var(--line)]">
          {examples.map((ex, i) => (
            <li
              key={`${ex.plain}:${i}`}
              className="flex items-center gap-2 py-3 border-b border-[color:var(--line)]"
            >
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <span
                  lang="ja"
                  className="text-[18px] leading-loose"
                  style={{ fontFamily: "var(--font-jp-sans)", color: "var(--fg)" }}
                >
                  <RubyText text={ex.ruby} />
                </span>
                <span data-answer className="text-small text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{ex.ko}</span>
              </div>
              <SpeakButton text={ex.plain} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function VocabBack({ card }: { card: VocabCard }) {
  return (
    <div className="flex flex-col gap-3">
      <div style={{ containerType: "inline-size" }}>
        <div
          className="leading-tight font-semibold"
          style={{
            fontSize: fitFontSize(56, card.word, 28),
            fontFamily: "var(--font-jp-serif)",
            color: "var(--fg)",
            letterSpacing: "-0.02em",
          }}
        >
          {card.ruby ? <KeepReadings><RubyText text={card.ruby} /></KeepReadings> : card.word}
        </div>
      </div>
      {!card.ruby && card.reading !== card.word && (
        <div
          data-answer
          className="text-[16px] text-[color:var(--fg-faint)]"
          style={{ fontFamily: "var(--font-jp-sans)" }}
        >
          {card.reading}
        </div>
      )}
      <div data-answer className="text-em text-[color:var(--fg)] leading-relaxed font-medium mt-1 break-keep [overflow-wrap:anywhere]">
        {card.koreanMeanings.join(", ")}
      </div>
      <CompoundLine card={card} />
      <WordInPassages card={card} />
      <ConfusableNote kind="vocab" refId={card.word} />
    </div>
  );
}

/** 공부 카드에 붙일 기본 활용 (한자 표기로 — 가린 읽기가 새지 않게). 활용 안 되면 []. */
function basicFormsOf(card: VocabCard): string[] {
  const out: string[] = [];
  try {
    if (card.verbGroup && card.verbGroup !== "not_verb") {
      const g = card.verbGroup;
      for (const f of ["masu", "te", "ta", "nai"] as const) out.push(conjugate(card.word, g, f));
    } else if (card.adjGroup && card.adjGroup !== "not_adj") {
      const g = card.adjGroup;
      for (const f of ["negative", "past", "te"] as const) out.push(conjugateAdj(card.word, g, f));
    }
  } catch {
    return [];
  }
  return out;
}
