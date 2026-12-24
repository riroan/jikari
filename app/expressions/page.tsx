"use client";

import { Suspense, useMemo, useState } from "react";
import { useIsClient } from "@/lib/use-is-client";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ModePageShell } from "@/components/ModePageShell";
import { ExpressionBack, ExpressionQuiz } from "@/components/ExpressionParts";
import { StudyCard } from "@/components/StudyCard";
import { EmptyCardsState } from "@/components/EmptyCardsState";
import { useStore } from "@/lib/store";
import { WeakEmptyNotice, WeakKey } from "@/components/WeakKey";
import { useWeakIds } from "@/lib/use-weak-ids";
import { SessionSummary } from "@/components/SessionSummary";
import { useQuizRun } from "@/lib/use-quiz-run";
import { useStudyAgain } from "@/lib/use-study-again";
import { useRestingIds } from "@/lib/use-resting";
import { withoutResting } from "@/lib/srs";
import {
  chooseDirection,
  getExpression,
} from "@/lib/data";
import { useCardsStore } from "@/lib/cards-store";
import { shuffleIds, weightedShuffleIds } from "@/lib/deck";
import { INITIAL_RATING, expectedScore, quantizeRating, registerDifficulty } from "@/lib/rating";
import type { ExpressionCard } from "@/lib/types";

type StudyMode = "study" | "quiz";

export default function ExpressionsPage() {
  return (
    <Suspense fallback={<Shell />}>
      <WeakKey>
        <ExpressionsPageInner />
      </WeakKey>
    </Suspense>
  );
}

function ExpressionsPageInner() {
  const mounted = useIsClient();

  const searchParams = useSearchParams();
  const mode: StudyMode = searchParams.get("mode") === "study" ? "study" : "quiz";

  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const markKnown = useStore((s) => s.markKnown);
  const getBox = useStore((s) => s.getBox);
  const allExpressionIds = useCardsStore((s) => s.expressionIds);
  const expressionById = useCardsStore((s) => s.expressionById);
  // 말투 필터 (?register=casual 등)
  const regParam = searchParams.get("register");
  const register = isRegisterFilter(regParam) ? regParam : "all";
  const expressionIds = useMemo(
    () => (register === "all" ? allExpressionIds : allExpressionIds.filter((id) => expressionById.get(id)?.register === register)),
    [allExpressionIds, expressionById, register],
  );
  const rating = useStore((s) => s.ratings.expression ?? INITIAL_RATING);
  const ratingTier = quantizeRating(rating);

  const [epoch, setEpoch] = useState(0);
  const [index, setIndex] = useState(0);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));

  const [weakIds, emptyWeak] = useWeakIds("expression", expressionIds);
  const resting = useRestingIds("expression", epoch);
  const deck = useMemo(
    () =>
      weakIds
        ? shuffleIds(weakIds, seed + epoch * 7919)
        : mode === "study"
        ? shuffleIds(withoutResting(expressionIds, resting), seed + epoch * 7919)
        : weightedShuffleIds(
            withoutResting(expressionIds, resting),
            (id) => getBox("expression", id),
            seed + epoch * 7919,
            {
              difficultyOf: (id) => registerDifficulty(expressionById.get(id)),
              rating: ratingTier,
            },
          ),
    // ratingTier, not rating: re-sample once the rating has actually moved.
    [weakIds, mode, seed, epoch, expressionIds, getBox, expressionById, ratingTier, resting],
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
  const cardId = (mode === "study" ? studyAgain.dueId : null) ?? run.retryId ?? deck[index % deck.length] ?? expressionIds[0];
  const card: ExpressionCard | undefined = getExpression(cardId);

  if (!mounted) {
    return <Shell />;
  }

  if (!card) {
    return (
      <Shell>
        <EmptyState />
      </Shell>
    );
  }

  if (mode === "study") {
    return (
      <Shell>
        <StudyCard
          body={<ExpressionBack card={card} />}
          speak={card.ruby ?? card.expression_jp}
          grade={{ mode: "expression", cardId: card.id, difficulty: registerDifficulty(card) }}
          hideable
          again={studyAgain.dueId === card.id}
          onJudged={(known) => studyAgain.judged(card.id, known, advance)}
          shadow
          position={index + 1}
          total={deck.length}
          onPrev={retreat}
          onNext={advance}
        />
      </Shell>
    );
  }

  const box = getBox("expression", card.id);
  const direction = chooseDirection(box, card.id, epoch);

  return (
    <Shell>
      {emptyWeak && <WeakEmptyNotice />}
      <ExpressionQuiz
        card={card}
        direction={direction}
        seed={seed + index + epoch * 977}
        expected={expectedScore(ratingTier, registerDifficulty(card))}
        onResolved={(wasCorrect) => {
          if (!run.retrying) {
            review(
              "expression",
              card.id,
              wasCorrect,
              "choice",
              registerDifficulty(card),
            );
            recordQuizResult("expression", wasCorrect);
          }
          run.record(card.id, wasCorrect, card.expression_jp, card.translation_ko, card.expression_jp, `expression:${card.id}`);
          if (!run.retrying) advance();
        }}
        // 새 카드·낮은 상자를 맞혔을 때만: 「이미 잘 알아요」 — review 대신 쉬게 하고 정답으로 센다.
        onKnown={
          run.retrying || box > 2
            ? undefined
            : () => {
                markKnown("expression", card.id);
                recordQuizResult("expression", true);
                run.record(card.id, true, card.expression_jp, card.translation_ko, card.expression_jp, `expression:${card.id}`);
                advance();
              }
        }
      />
    </Shell>
  );
}

function Shell({ children }: { children?: React.ReactNode }) {
  return (
    <ModePageShell statKey="expression" dueKey="expression" title="表現" titleVariant="subdued" afterHeader={<RegisterChips />}>
      {children}
    </ModePageShell>
  );
}

type RegisterFilter = "all" | "casual" | "polite" | "humble";
const REGISTER_FILTERS: readonly RegisterFilter[] = ["all", "casual", "polite", "humble"];
const REGISTER_FILTER_LABEL: Record<RegisterFilter, string> = { all: "전체", casual: "반말", polite: "존댓말", humble: "경어" };
const isRegisterFilter = (raw: string | null): raw is RegisterFilter =>
  raw !== null && (REGISTER_FILTERS as readonly string[]).includes(raw);

/** 말투 칩: 모드·약점 설정은 유지한 채 ?register=만 바꾼다. */
function RegisterChips() {
  const searchParams = useSearchParams();
  const expressions = useCardsStore((s) => s.expressions);
  const raw = searchParams.get("register");
  const active: RegisterFilter = isRegisterFilter(raw) ? raw : "all";
  const counts = useMemo(() => {
    const out = { all: expressions.length, casual: 0, polite: 0, humble: 0 } as Record<RegisterFilter, number>;
    for (const e of expressions) out[e.register as Exclude<RegisterFilter, "all">] += 1;
    return out;
  }, [expressions]);
  const hrefFor = (r: RegisterFilter) => {
    const q = new URLSearchParams(searchParams.toString());
    if (r === "all") q.delete("register");
    else q.set("register", r);
    const qs = q.toString();
    return qs ? `/expressions?${qs}` : "/expressions";
  };
  return (
    <nav aria-label="말투" className="-mt-2 mb-5 flex flex-wrap gap-1.5">
      {REGISTER_FILTERS.filter((r) => r === "all" || counts[r] > 0).map((r) => (
        <Link
          key={r}
          href={hrefFor(r)}
          replace
          aria-current={active === r ? "true" : undefined}
          className={`hit-44 inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-sm border text-caption transition-colors ${
            active === r
              ? "border-[color:var(--fg)] text-[color:var(--fg)]"
              : "border-[color:var(--line)] text-[color:var(--fg-faint)] hover:text-[color:var(--fg-soft)]"
          }`}
        >
          {REGISTER_FILTER_LABEL[r]}
          <span className="tabular-nums text-tiny">{counts[r]}</span>
        </Link>
      ))}
    </nav>
  );
}

function EmptyState() {
  return (
    <EmptyCardsState
      label="아직 일상표현 카드가 없어요."
      hint="migration 0011 + seed import 필요"
    />
  );
}

