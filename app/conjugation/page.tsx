"use client";

import { fitFontSize } from "@/lib/fit-text";
import { Suspense, useMemo, useState } from "react";
import { useIsClient } from "@/lib/use-is-client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ConjugationCard } from "@/components/ConjugationCard";
import { FormChips } from "@/components/FormChips";
import { MixedScript } from "@/components/MixedScript";
import { looksIchidan, verbRule } from "@/lib/conjugation-rule";
import { RunKey } from "@/components/RunKey";
import { LevelEmpty, SubjectLevelChips } from "@/components/LevelChips";
import { RankStrip } from "@/components/RankStrip";
import { useStudyAgain } from "@/lib/use-study-again";
import { useRestingIds } from "@/lib/use-resting";
import { useStudiedFirst, wordOfForm } from "@/lib/studied-first";
import { useStudyDeck } from "@/lib/use-study-deck";
import { useIdsAtLevel, useLevel, useStudyMode } from "@/lib/use-level";
import { ModePageShell } from "@/components/ModePageShell";
import { StudyCard } from "@/components/StudyCard";
import { KeepReadings, RubyText } from "@/components/Furigana";
import { useStore } from "@/lib/store";
import { SessionSummary } from "@/components/SessionSummary";
import { useQuizRun } from "@/lib/use-quiz-run";
import { SpeakButton } from "@/components/SpeakButton";
import { answerOf } from "@/lib/quiz-run";
import { useCardsStore } from "@/lib/cards-store";
import { pickByDifficulty, shuffleIds } from "@/lib/deck";
import {
  conjugationFormDifficulty,
  difficultyOfJlpt, ratingOf,
  quantizeRating,
} from "@/lib/rating";
import {
  conjugate,
  ConjugationError,
  FORM_LABELS_KO,
  GROUP_LABELS_JP,
  GROUP_LABELS_KO,
  formsFor,
  srsCardId,
} from "@/lib/conjugation";
import { isPhrase } from "@/lib/phrase";
import type { ConjugationForm, VerbGroup, VocabCard } from "@/lib/types";
import { ALL_CONJUGATION_FORMS } from "@/lib/types";


type ConjugatableVerb = VocabCard & {
  verbGroup: Exclude<VerbGroup, "not_verb">;
};

function isConjugatable(v: VocabCard): v is ConjugatableVerb {
  return (
    (v.verbGroup === "godan" ||
      v.verbGroup === "ichidan" ||
      v.verbGroup === "irregular") &&
    !isPhrase(v.word)
  );
}

/** 기록은 활용형마다 따로라, 표 한 장의 판정은 소리 변화의 핵심인 て형에 적는다. */
const STUDY_FORM: ConjugationForm = "te";
const studyCardId = (id: string) => srsCardId(id, STUDY_FORM);

export default function ConjugationPage() {
  return (
    <Suspense fallback={<Shell />}>
      <RunKey>
        <ConjugationPageInner />
      </RunKey>
    </Suspense>
  );
}

function ConjugationPageInner() {
  const mounted = useIsClient();

  const searchParams = useSearchParams();
  const mode = useStudyMode();
  const rankKey = mode === "rank" ? "conjugation" as const : undefined;
  const { level } = useLevel("conjugation");

  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const vocab = useCardsStore((s) => s.vocab);
  const ratingTier = quantizeRating(
    ratingOf(useStore((s) => s.ratings), "conjugation"),
  );

  const formParam = rankKey ? null : searchParams.get("form");
  // 고급형 칩을 고르면 그 형을 못 묻는 경어 동사는 덱에서 뺀다
  const verbs = useMemo(
    () =>
      vocab
        .filter(isConjugatable)
        .filter((v) => !formParam || formsFor(v.word).some((f) => f === formParam)),
    [vocab, formParam],
  );
  const allIds = useMemo(() => verbs.map((v) => v.id), [verbs]);
  const verbIds = useIdsAtLevel("conjugation", allIds, level);
  const verbById = useMemo(
    () => new Map(verbs.map((v) => [v.id, v])),
    [verbs],
  );

  const [epoch, setEpoch] = useState(0);
  const [index, setIndex] = useState(0);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));

  const mixedDeck = useMemo(
    () => shuffleIds(verbIds, seed + epoch * 7919),
    [seed, epoch, verbIds],
  );

  const resting = useRestingIds("conjugation", epoch);
  // 연습은 배운 카드부터
  const quizDeck = useStudiedFirst(mode === "quiz", "conjugation", mixedDeck, verbIds, seed + epoch, wordOfForm);
  // 공부는 난이도순 고정, 마지막으로 본 카드부터
  const deck = useStudyDeck({
    subject: "conjugation", study: mode === "study", ids: verbIds, level, resting, cardIdOf: studyCardId,
    quizDeck, index, setIndex,
  });

  const studyAgain = useStudyAgain();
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

  if (!mounted) return <Shell />;
  if (verbs.length === 0) return <Shell><EmptyState /></Shell>;
  if (verbIds.length === 0) return <Shell><LevelEmpty /></Shell>;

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
  // 재시도 id는 "카드id:형" — 틀린 그 활용형을 다시 낸다.
  const retryAt = run.retryId?.lastIndexOf(":") ?? -1;
  const retryForm = retryAt > 0 ? run.retryId!.slice(retryAt + 1) : null;
  const cardId = retryAt > 0 ? run.retryId!.slice(0, retryAt) : ((mode === "study" ? studyAgain.dueId : null) ?? deck[index] ?? verbIds[0]);
  const verb = cardId ? verbById.get(cardId) : undefined;
  if (!verb) return <Shell />;

  if (mode === "study") {
    return (
      <Shell>
        <StudyCard
          body={<ConjugationStudyBody verb={verb} />}
          grade={{ mode: "conjugation", cardId: studyCardId(verb.id), difficulty: conjugationFormDifficulty(STUDY_FORM), part: FORM_LABELS_KO[STUDY_FORM] }}
          again={studyAgain.dueId === verb.id}
          onJudged={(known) => studyAgain.judged(verb.id, known, advance)}
          hideable
          position={index + 1}
          total={deck.length}
          onRestart={() => setIndex(0)}
          onPrev={retreat}
          onNext={advance}
        />
      </Shell>
    );
  }

  // 난이도는 동사가 아니라 활용형에 있다 — 초심자에게 使役이 균등 확률로
  // 나오지 않도록 θ 근처의 형을 뽑는다.
  const formSeed = seed + index + epoch * 977;
  const picked = pickByDifficulty(
    formsFor(verb.word),
    conjugationFormDifficulty,
    // 난이도를 골랐으면 단어뿐 아니라 묻는 형도 그 레벨 쯤으로
    level ? difficultyOfJlpt(level) : ratingTier,
    formSeed,
  );
  const form =
    ALL_CONJUGATION_FORMS.find((f) => f === retryForm) ??
    ALL_CONJUGATION_FORMS.find((f) => f === formParam) ??
    picked;

  return (
    <Shell>
      <ConjugationCard
        key={`${verb.id}:${form}:${epoch}:${index}`}
        verb={verb}
        form={form}
        onResolved={(wasCorrect) => {
          if (!run.retrying) {
            review(
              "conjugation",
              srsCardId(verb.id, form),
              wasCorrect,
              "typed",
              conjugationFormDifficulty(form),
              undefined,
              undefined,
              rankKey,
            );
            recordQuizResult("conjugation", wasCorrect);
          }
          run.record(`${verb.id}:${form}`, wasCorrect, `${verb.word} ${FORM_LABELS_KO[form]}`, answerOf(() => conjugate(verb.reading, verb.verbGroup, form)));
          if (!run.retrying) advance();
        }}
      />
    </Shell>
  );
}

function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <ModePageShell
      statKey="conjugation"
      dueKey="conjugation"
      title="活用"
      afterHeader={<ShellTop />}
    >
      {children}
    </ModePageShell>
  );
}

function ShellTop() {
  if (useStudyMode() === "rank") return <RankStrip rankKey="conjugation" />;
  return (
    <>
      <FormChips basePath="/conjugation" forms={ALL_CONJUGATION_FORMS} labels={FORM_LABELS_KO} />
      <SubjectLevelChips subject="conjugation" />
    </>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col gap-5 pt-8 text-[color:var(--fg-soft)]">
      <div
        className="text-em font-medium leading-relaxed"
        style={{ fontFamily: "var(--font-kr-sans)" }}
      >
        공부할 동사가 아직 없어요.
      </div>
      <div
        className="text-small text-[color:var(--fg-faint)] leading-relaxed"
        style={{ fontFamily: "var(--font-kr-sans)" }}
      >
        단어에 분류가 붙으면 이곳에 나타납니다.
      </div>
      <Link
        href="/vocab"
        className="inline-block mt-4 px-4 py-3 text-small text-center border border-[color:var(--line)] rounded-sm hover:bg-[color:var(--bg-deep)] transition-colors"
        style={{ fontFamily: "var(--font-kr-sans)" }}
      >
        단어로 가기
      </Link>
    </div>
  );
}

function ConjugationStudyBody({ verb }: { verb: ConjugatableVerb }) {
  // Compute all 10 forms once. Use reading variant (hiragana) as the primary
  // display — the study card is a reference view, so kana is easier to scan.
  const rows = formsFor(verb.word).map((form) => {
    let answer: string;
    try {
      answer = conjugate(verb.reading, verb.verbGroup, form);
    } catch (e) {
      // ConjugationError = "this verb/form combination has no valid output"
      // and is the expected failure mode. Anything else is a real bug;
      // surface it instead of silently swallowing.
      if (!(e instanceof ConjugationError)) throw e;
      answer = "—";
    }
    return { form, answer };
  });

  // 예외 1그룹(帰る)은 표 줄마다 말고 그룹 이름 옆에 한 번
  const rule = (form: ConjugationForm) => verbRule(verb.word, verb.reading, verb.verbGroup, form, false);
  const exceptionGodan = verb.verbGroup === "godan" && looksIchidan(verb.reading);

  return (
    <div className="flex flex-col gap-5">
      {/* Hero */}
      <div style={{ containerType: "inline-size" }}>
        <div
          className="leading-tight font-semibold"
          style={{
            fontSize: fitFontSize(56, verb.word, 28),
            fontFamily: "var(--font-jp-serif)",
            letterSpacing: "-0.02em",
            color: "var(--fg)",
          }}
        >
          {verb.ruby ? <KeepReadings><RubyText text={verb.ruby} /></KeepReadings> : verb.word}
        </div>
        {!verb.ruby && verb.reading !== verb.word && (
          <div
            className="mt-2 text-meta text-[color:var(--fg-faint)]"
            style={{ fontFamily: "var(--font-jp-sans)" }}
          >
            {verb.reading}
          </div>
        )}
        <div data-answer className="mt-4 text-em text-[color:var(--fg)] leading-relaxed font-medium break-keep [overflow-wrap:anywhere]">
          {verb.koreanMeanings.join(", ")}
        </div>
        <div className="mt-2 text-caption text-[color:var(--fg-faint)]">
          <span style={{ fontFamily: "var(--font-kr-sans)" }}>
            {GROUP_LABELS_KO[verb.verbGroup]}
          </span>
          <span className="mx-1.5">·</span>
          <span style={{ fontFamily: "var(--font-jp-sans)" }}>
            {GROUP_LABELS_JP[verb.verbGroup]}
          </span>
          {exceptionGodan && (
            <span className="block" style={{ fontFamily: "var(--font-kr-sans)" }}>
              예외 — 2그룹처럼 생긴 1그룹
            </span>
          )}
        </div>
      </div>

      {/* Conjugation table */}
      <div className="mt-2 border-t border-[color:var(--line)]">
        {rows.map(({ form, answer }) => (
          <div
            key={form}
            className="flex flex-wrap items-baseline justify-between gap-x-4 border-b last:border-b-0 border-[color:var(--line)] py-2.5"
          >
            <span
              className="text-label text-[color:var(--fg-faint)] tracking-tab font-medium min-w-[56px]"
              style={{ fontFamily: "var(--font-kr-sans)" }}
            >
              <MixedScript text={FORM_LABELS_KO[form]} />
            </span>
            <span
              className="ml-auto flex max-w-full items-center text-em text-[color:var(--fg)] text-right"
              style={{ fontFamily: "var(--font-jp-sans)" }}
            >
              <span data-answer className="min-w-0 [overflow-wrap:anywhere]">{answer}</span>
              {answer !== "—" && (
                <span className="-my-3 ml-1 shrink-0">
                  <SpeakButton text={answer} />
                </span>
              )}
            </span>
            {rule(form) && (
              <div
                className="basis-full mt-0.5 text-label text-[color:var(--fg-faint)]"
                style={{ fontFamily: "var(--font-kr-sans)" }}
              >
                <MixedScript text={rule(form)} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
