"use client";

import { fitFontSize } from "@/lib/fit-text";
import { Suspense, useMemo, useState } from "react";
import { useIsClient } from "@/lib/use-is-client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AdjectiveCard } from "@/components/AdjectiveCard";
import { FormChips } from "@/components/FormChips";
import { MixedScript } from "@/components/MixedScript";
import { adjRule } from "@/lib/conjugation-rule";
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
  ADJ_FORM_LABELS_KO,
  ADJ_GROUP_LABELS_JP,
  ADJ_GROUP_LABELS_KO,
  AdjectiveConjugationError,
  conjugateAdj,
} from "@/lib/adjective";
import { isPhrase } from "@/lib/phrase";
import type { AdjGroup, VocabCard } from "@/lib/types";
import { ADJ_FORMS_FOR, COMMON_ADJ_FORMS } from "@/lib/types";
import {
  adjectiveFormDifficulty,
  difficultyOfJlpt, ratingOf,
  quantizeRating,
} from "@/lib/rating";


type ConjugatableAdj = VocabCard & {
  adjGroup: Exclude<AdjGroup, "not_adj">;
};

function isConjugatable(v: VocabCard): v is ConjugatableAdj {
  return (v.adjGroup === "i_adj" || v.adjGroup === "na_adj") && !isPhrase(v.word);
}

/** 기록은 활용형마다 따로라, 표 한 장의 판정은 い·な형용사가 갈리는 과거형에 적는다. */
const STUDY_FORM = "past" as const;
const studyCardId = (id: string) => `${id}:${STUDY_FORM}`;

export default function AdjectivePage() {
  return (
    <Suspense fallback={<Shell />}>
      <RunKey>
        <AdjectivePageInner />
      </RunKey>
    </Suspense>
  );
}

function AdjectivePageInner() {
  const mounted = useIsClient();

  const searchParams = useSearchParams();
  const mode = useStudyMode();
  const rankKey = mode === "rank" ? "adjective" as const : undefined;
  const { level } = useLevel("adjective");

  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const vocab = useCardsStore((s) => s.vocab);
  const ratingTier = quantizeRating(
    ratingOf(useStore((s) => s.ratings), "adjective"),
  );

  const adjs = useMemo(() => vocab.filter(isConjugatable), [vocab]);
  const allIds = useMemo(() => adjs.map((v) => v.id), [adjs]);
  const adjIds = useIdsAtLevel("adjective", allIds, level);
  const adjById = useMemo(
    () => new Map(adjs.map((v) => [v.id, v])),
    [adjs],
  );

  const [epoch, setEpoch] = useState(0);
  const [index, setIndex] = useState(0);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));

  const mixedDeck = useMemo(
    () => shuffleIds(adjIds, seed + epoch * 7919),
    [seed, epoch, adjIds],
  );

  const resting = useRestingIds("adjective", epoch);
  // 연습은 배운 카드부터
  const quizDeck = useStudiedFirst(mode === "quiz", "adjective", mixedDeck, adjIds, seed + epoch, wordOfForm);
  // 공부는 난이도순 고정, 마지막으로 본 카드부터
  const deck = useStudyDeck({
    subject: "adjective", study: mode === "study", ids: adjIds, level, resting, cardIdOf: studyCardId,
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
  if (adjs.length === 0) return <Shell><EmptyState /></Shell>;
  if (adjIds.length === 0) return <Shell><LevelEmpty /></Shell>;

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
  const cardId = retryAt > 0 ? run.retryId!.slice(0, retryAt) : ((mode === "study" ? studyAgain.dueId : null) ?? deck[index] ?? adjIds[0]);
  const adj = cardId ? adjById.get(cardId) : undefined;
  if (!adj) return <Shell />;

  if (mode === "study") {
    return (
      <Shell>
        <StudyCard
          body={<AdjectiveStudyBody adj={adj} />}
          grade={{ mode: "adjective", cardId: studyCardId(adj.id), difficulty: adjectiveFormDifficulty(STUDY_FORM), part: ADJ_FORM_LABELS_KO[STUDY_FORM] }}
          again={studyAgain.dueId === adj.id}
          onJudged={(known) => studyAgain.judged(adj.id, known, advance)}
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

  // 그룹에 맞는 형 중에서 θ 근처의 난이도를 뽑는다 (활용 퀴즈와 같은 축).
  const applicableForms = ADJ_FORMS_FOR[adj.adjGroup];
  const formSeed = seed + index + epoch * 977;
  const picked = pickByDifficulty(
    applicableForms,
    adjectiveFormDifficulty,
    // 난이도를 골랐으면 단어뿐 아니라 묻는 형도 그 레벨 쯤으로
    level ? difficultyOfJlpt(level) : ratingTier,
    formSeed,
  );
  const formParam = rankKey ? null : searchParams.get("form");
  const form =
    applicableForms.find((f) => f === retryForm) ??
    applicableForms.find((f) => f === formParam) ??
    picked;

  return (
    <Shell>
      <AdjectiveCard
        key={`${adj.id}:${form}:${epoch}:${index}`}
        adj={adj}
        form={form}
        onResolved={(wasCorrect) => {
          if (!run.retrying) {
            review(
              "adjective",
              `${adj.id}:${form}`,
              wasCorrect,
              "typed",
              adjectiveFormDifficulty(form),
              undefined,
              undefined,
              rankKey,
            );
            recordQuizResult("adjective", wasCorrect);
          }
          run.record(`${adj.id}:${form}`, wasCorrect, `${adj.word} ${ADJ_FORM_LABELS_KO[form]}`, answerOf(() => conjugateAdj(adj.reading, adj.adjGroup, form)));
          if (!run.retrying) advance();
        }}
      />
    </Shell>
  );
}

function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <ModePageShell
      statKey="adjective"
      dueKey="adjective"
      title="形容詞"
      afterHeader={<ShellTop />}
    >
      {children}
    </ModePageShell>
  );
}

function ShellTop() {
  if (useStudyMode() === "rank") return <RankStrip rankKey="adjective" />;
  return (
    <>
      <FormChips basePath="/adjective" forms={COMMON_ADJ_FORMS} labels={ADJ_FORM_LABELS_KO} />
      <SubjectLevelChips subject="adjective" />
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
        공부할 형용사가 아직 없어요.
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

function AdjectiveStudyBody({ adj }: { adj: ConjugatableAdj }) {
  const applicableForms = ADJ_FORMS_FOR[adj.adjGroup];
  const rows = applicableForms.map((form) => {
    let answer: string;
    try {
      answer = conjugateAdj(adj.reading, adj.adjGroup, form);
    } catch (e) {
      // AdjectiveConjugationError = "this adj/form combination has no valid
      // output" and is the expected failure mode. Anything else is a real
      // bug; surface it instead of silently swallowing.
      if (!(e instanceof AdjectiveConjugationError)) throw e;
      answer = "—";
    }
    return { form, answer };
  });

  return (
    <div className="flex flex-col gap-5">
      <div style={{ containerType: "inline-size" }}>
        <div
          className="leading-tight font-semibold"
          style={{
            fontSize: fitFontSize(56, adj.word, 28),
            fontFamily: "var(--font-jp-serif)",
            letterSpacing: "-0.02em",
            color: "var(--fg)",
          }}
        >
          {adj.ruby ? <KeepReadings><RubyText text={adj.ruby} /></KeepReadings> : adj.word}
        </div>
        {!adj.ruby && adj.reading !== adj.word && (
          <div
            className="mt-2 text-meta text-[color:var(--fg-faint)]"
            style={{ fontFamily: "var(--font-jp-sans)" }}
          >
            {adj.reading}
          </div>
        )}
        <div data-answer className="mt-4 text-em text-[color:var(--fg)] leading-relaxed font-medium break-keep [overflow-wrap:anywhere]">
          {adj.koreanMeanings.join(", ")}
        </div>
        <div className="mt-2 text-caption text-[color:var(--fg-faint)]">
          <span style={{ fontFamily: "var(--font-kr-sans)" }}>
            {ADJ_GROUP_LABELS_KO[adj.adjGroup]}
          </span>
          <span className="mx-1.5">·</span>
          <span style={{ fontFamily: "var(--font-jp-sans)" }}>
            {ADJ_GROUP_LABELS_JP[adj.adjGroup]}
          </span>
        </div>
      </div>

      <div className="mt-2 border-t border-[color:var(--line)]">
        {rows.map(({ form, answer }) => (
          <div
            key={form}
            className="flex flex-wrap items-baseline justify-between gap-x-4 border-b last:border-b-0 border-[color:var(--line)] py-2.5"
          >
            <span
              className="text-label text-[color:var(--fg-faint)] tracking-tab font-medium min-w-[72px]"
              style={{ fontFamily: "var(--font-kr-sans)" }}
            >
              <MixedScript text={ADJ_FORM_LABELS_KO[form]} />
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
            {adjRule(adj.word, adj.adjGroup, form) && (
              <div
                className="basis-full mt-0.5 text-label text-[color:var(--fg-faint)]"
                style={{ fontFamily: "var(--font-kr-sans)" }}
              >
                <MixedScript text={adjRule(adj.word, adj.adjGroup, form)} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
