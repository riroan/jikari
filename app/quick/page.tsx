"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ModePageShell } from "@/components/ModePageShell";
import { SpeakingCard } from "@/components/SpeakingCard";
import { SessionSummary } from "@/components/SessionSummary";
import { EmptyCardsState } from "@/components/EmptyCardsState";
import { useCardsStore } from "@/lib/cards-store";
import { useStore } from "@/lib/store";
import { weightedShuffleIds } from "@/lib/deck";
import { dictationReading } from "@/lib/dictation";
import { takeSlow } from "@/lib/srs";
import { useIsClient } from "@/lib/use-is-client";
import { useQuizRun } from "@/lib/use-quiz-run";

/**
 * 순발력 말하기(瞬発) — 한국어 상황을 보고 제한 시간 안에 일본어로 말한다.
 * 상황→표현 떠올리기는 일상표현 SRS(recall)가 재는 값 그대로라 같은 기록(mode "expression")에 쌓는다.
 */
const SECONDS = 8;
const MAX_READING = 24;

/** 「생존」 묶음: 되묻기·버티기 표현(sv…) + 같은 용도로 이미 있던 표현. */
const SURVIVAL_EXISTING = new Set(["e014", "e032", "e033", "e034", "e035", "e048", "e078", "e079", "e080"]);
const isSurvival = (id: string) => id.startsWith("sv") || SURVIVAL_EXISTING.has(id);

type DeckKind = "survival" | "all";

export default function QuickPage() {
  return (
    <Suspense fallback={<Shell active="survival" />}>
      <KindSwitch />
    </Suspense>
  );
}

function KindSwitch() {
  const kind: DeckKind = useSearchParams().get("set") === "all" ? "all" : "survival";
  return <Quick key={kind} kind={kind} />;
}

function Quick({ kind }: { kind: DeckKind }) {
  const mounted = useIsClient();
  const expressionIds = useCardsStore((s) => s.expressionIds);
  const expressionById = useCardsStore((s) => s.expressionById);
  const getBox = useStore((s) => s.getBox);
  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [index, setIndex] = useState(0);
  const deck = useMemo(() => {
    const ids = expressionIds.filter((id) => {
      if (kind === "survival" && !isSurvival(id)) return false;
      const c = expressionById.get(id);
      const r = c && dictationReading(c.ruby ?? c.expression_jp);
      return !!r && r.length <= MAX_READING;
    });
    return weightedShuffleIds(ids, (id) => getBox("expression", id), seed);
  }, [expressionIds, expressionById, kind, seed, getBox]);
  const run = useQuizRun(deck.length);
  const shell = (children?: React.ReactNode) => <Shell active={kind}>{children}</Shell>;

  if (!mounted) return shell();
  if (deck.length === 0)
    return shell(<EmptyCardsState label="말할 표현이 아직 없어요." hint="표현 카드 시드 필요" />);
  if (run.summary)
    return shell(<SessionSummary summary={run.summary} onRetry={run.retryMissed} onNext={run.next} />);

  const card = expressionById.get(run.retryId ?? deck[index % deck.length]);
  const reading = card && dictationReading(card.ruby ?? card.expression_jp);
  if (!card || !reading) return shell();
  return shell(
    <SpeakingCard
      key={`${card.id}:${index}`}
      card={card}
      reading={reading}
      timeLimit={SECONDS}
      onResolved={(ok) => {
        if (!run.retrying) {
          takeSlow(); // 시간은 여기서 따로 재므로 남아 있는 느림 표시는 버린다.
          review("expression", card.id, ok, "typed");
          recordQuizResult("expression", ok);
        }
        run.record(card.id, ok, card.expression_jp, card.translation_ko, card.expression_jp);
        if (!run.retrying) setIndex((i) => i + 1);
      }}
    />,
  );
}

function Shell({ active, children }: { active: DeckKind; children?: React.ReactNode }) {
  return (
    <ModePageShell
      title="瞬発"
      afterHeader={
        <div role="tablist" aria-label="표현 묶음" className="flex gap-5 mb-8 border-b border-[color:var(--line)]">
          {(
            [
              ["survival", "/quick", "생존 표현"],
              ["all", "/quick?set=all", "전체 표현"],
            ] as const
          ).map(([kind, href, label]) => (
            <Link
              key={kind}
              role="tab"
              aria-selected={active === kind}
              href={href}
              className={`inline-flex items-center min-h-[44px] py-2 -mb-px border-b-2 text-small tracking-wide ${
                active === kind
                  ? "text-[color:var(--fg)] border-[color:var(--accent-korean)]"
                  : "text-[color:var(--fg-faint)] border-transparent hover:text-[color:var(--fg-soft)]"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      }
    >
      {children}
    </ModePageShell>
  );
}
