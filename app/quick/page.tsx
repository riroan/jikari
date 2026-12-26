"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SubjectLevelChips } from "@/components/LevelChips";
import { RunKey } from "@/components/RunKey";
import { useIdsAtLevel, useLevel } from "@/lib/use-level";
import { ModePageShell } from "@/components/ModePageShell";
import { ReplyCard } from "@/components/ReplyCard";
import { SpeakMission } from "@/components/SpeakMission";
import { SpeakingCard } from "@/components/SpeakingCard";
import { SessionSummary } from "@/components/SessionSummary";
import { EmptyCardsState } from "@/components/EmptyCardsState";
import { useCardsStore } from "@/lib/cards-store";
import { useStore } from "@/lib/store";
import { weightedShuffleIds } from "@/lib/deck";
import { dictationReading } from "@/lib/dictation";
import { REPLY_PAIRS } from "@/lib/reply-pairs";
import { SHOP_SCENE, STAFF_LINES, isSurvival, sceneById, type Scene } from "@/lib/scenes";
import { cardKey, takeSlow, withoutResting } from "@/lib/srs";
import { useRestingIds } from "@/lib/use-resting";
import { useIsClient } from "@/lib/use-is-client";
import { useQuizRun } from "@/lib/use-quiz-run";
import type { ExpressionCard } from "@/lib/types";

/**
 * 순발력 말하기(瞬発) — 한국어 상황을 보고 제한 시간 안에 일본어로 말한다.
 * 상황→표현 떠올리기는 일상표현 SRS(recall)가 재는 값 그대로라 같은 기록(mode "expression")에 쌓는다.
 */
const SECONDS = 8;
const MAX_READING = 24;

type DeckKind = "survival" | "shop" | "reply" | "all" | "words" | "scene";

/** 단어 말하기: 뜻을 보고 단어 하나를 꺼내는 데는 표현보다 짧은 시간. */
const WORD_SECONDS = 5;

export default function QuickPage() {
  return (
    <Suspense fallback={<Shell active="survival" />}>
      <RunKey>
        <KindSwitch />
      </RunKey>
    </Suspense>
  );
}

function KindSwitch() {
  const set = useSearchParams().get("set");
  const scene = set?.startsWith("scene:") ? sceneById(set.slice("scene:".length)) : undefined;
  if (scene) return <Quick key={scene.id} kind="scene" scene={scene} />;
  const kind: DeckKind = set === "all" || set === "shop" || set === "reply" || set === "words" ? set : "survival";
  if (kind === "words") return <QuickWords />;
  if (kind === "reply") return <QuickReplies />;
  return <Quick key={kind} kind={kind} />;
}

/**
 * 대답 연습 — 점원 말을 듣고 내 대답을 말한다 (lib/reply-pairs). 표현 SRS가 아니라 연습 기록만 남긴다.
 */
function QuickReplies() {
  const mounted = useIsClient();
  const expressionById = useCardsStore((s) => s.expressionById);
  const earnPractice = useStore((s) => s.earnPractice);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [index, setIndex] = useState(0);
  const deck = useMemo(
    () => weightedShuffleIds(REPLY_PAIRS.filter((p) => expressionById.has(p.staffId)).map((p) => p.staffId), () => 1, seed),
    [expressionById, seed],
  );
  const run = useQuizRun(deck.length);
  const shell = (children?: React.ReactNode) => <Shell active="reply">{children}</Shell>;

  if (!mounted) return shell();
  if (deck.length === 0) return shell(<EmptyCardsState label="대답할 점원 말이 아직 없어요." hint="가게 표현 카드 시드 필요" />);
  if (run.summary)
    return shell(<SessionSummary summary={run.summary} onRetry={run.retryMissed} onNext={run.next} />);

  const id = run.retryId ?? deck[index % deck.length];
  const staff = expressionById.get(id);
  const pair = REPLY_PAIRS.find((p) => p.staffId === id);
  if (!staff || !pair) return shell();
  return shell(
    <ReplyCard
      key={`${id}:${index}:${run.retrying}`}
      staff={staff}
      answers={pair.answers}
      onResolved={(ok, heard) => {
        // 말로 만드는 대답이라 직접 입력과 같게, 음성으로 확인되면 말하기 가산까지
        if (!run.retrying) earnPractice(`reply:${id}`, ok, true, heard);
        run.record(id, ok, staff.expression_jp, staff.translation_ko, staff.expression_jp);
        if (!run.retrying) setIndex((i) => i + 1);
      }}
    />,
  );
}

/**
 * 단어 말하기 — 한국어 뜻을 보고 제한 시간 안에 일본어 단어를 말한다.
 * 알아보는 단어를 입으로 꺼내는 연습이라 한 번이라도 공부한 단어만, 단어 SRS(mode "vocab")에 쌓는다.
 */
function QuickWords() {
  const mounted = useIsClient();
  const vocabIds = useCardsStore((s) => s.vocabIds);
  const vocabById = useCardsStore((s) => s.vocabById);
  const getBox = useStore((s) => s.getBox);
  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [index, setIndex] = useState(0);
  const learningStates = useStore((s) => s.learningStates);
  // 「다시 안 보기」/익힌 카드는 쉬는 동안 빼서 180일 일정이 연습 정답으로 줄지 않게 (판 시작 때 한 번 읽음).
  const resting = useRestingIds("vocab", 0);
  // 공부한 단어 목록이 같으면 같은 문자열 — 판 도중 복습 기록이 바뀌어도 덱을 다시 섞지 않는다.
  const seenKey = vocabIds.filter((id) => (learningStates[cardKey("vocab", id)]?.lastReviewed ?? 0) > 0).join("\n");
  const pool = useMemo(() => {
    const seen = new Set(seenKey.split("\n"));
    return vocabIds.filter((id) => {
      const v = vocabById.get(id);
      return seen.has(id) && !!v && v.reading.length <= MAX_READING;
    });
  }, [vocabIds, vocabById, seenKey]);
  const ids = useIdsAtLevel("vocab", pool, useLevel("vocab", pool).level);
  const deck = useMemo(
    () => weightedShuffleIds(withoutResting(ids, resting), (id) => getBox("vocab", id), seed),
    [ids, seed, getBox, resting],
  );
  const run = useQuizRun(deck.length);
  const shell = (children?: React.ReactNode) => <Shell active="words" pool={pool}>{children}</Shell>;

  if (!mounted) return shell();
  if (deck.length === 0) return shell(<EmptyCardsState label="말할 단어가 아직 없어요." hint="단어를 먼저 공부하면 여기에 나와요" />);
  if (run.summary)
    return shell(<SessionSummary summary={run.summary} onRetry={run.retryMissed} onNext={run.next} />);

  const v = vocabById.get(run.retryId ?? deck[index % deck.length]);
  if (!v) return shell();
  // SpeakingCard는 표현 카드 모양을 받는다 — 단어를 그 모양으로 옮긴다.
  const card: ExpressionCard = {
    id: v.id,
    situation_ko: "",
    expression_jp: v.word,
    ruby: v.ruby,
    register: "polite",
    translation_ko: v.koreanMeanings.join(", "),
  };
  return shell(
    <SpeakingCard
      key={`${v.id}:${index}`}
      card={card}
      reading={v.reading}
      timeLimit={WORD_SECONDS}
      memoKey={cardKey("vocab", v.id)}
      onResolved={(ok, heard) => {
        if (!run.retrying) {
          takeSlow();
          review("vocab", v.id, ok, heard ? "spoken" : "typed");
          recordQuizResult("vocab", ok);
        }
        run.record(v.id, ok, v.word, v.koreanMeanings[0] ?? "", v.reading, cardKey("vocab", v.id));
        if (!run.retrying) setIndex((i) => i + 1);
      }}
    />,
  );
}

function Quick({ kind, scene }: { kind: DeckKind; scene?: Scene }) {
  const mounted = useIsClient();
  const expressionIds = useCardsStore((s) => s.expressionIds);
  const expressionById = useCardsStore((s) => s.expressionById);
  const getBox = useStore((s) => s.getBox);
  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [index, setIndex] = useState(0);
  const resting = useRestingIds("expression", 0);
  const pool = useMemo(() => {
    return expressionIds.filter((id) => {
      if (kind === "survival" && !isSurvival(id)) return false;
      if (STAFF_LINES.has(id)) return false;
      const c = expressionById.get(id);
      if (kind === "shop" && !(c && SHOP_SCENE.test(c.situation_ko))) return false;
      if (scene && !(c && scene.test(c))) return false;
      const r = c && dictationReading(c.ruby ?? c.expression_jp);
      return !!r && r.length <= MAX_READING;
    });
  }, [expressionIds, expressionById, kind, scene]);
  const ids = useIdsAtLevel("expression", pool, useLevel("expression", pool).level);
  const deck = useMemo(
    () => weightedShuffleIds(withoutResting(ids, resting), (id) => getBox("expression", id), seed),
    [ids, seed, getBox, resting],
  );
  const run = useQuizRun(deck.length);
  const shell = (children?: React.ReactNode) => (
    <Shell active={kind} pool={pool}>
      {scene && (
        // 장면별 회화에서 장면을 골라 들어온 덱
        <p className="-mt-4 mb-6 text-caption text-[color:var(--fg-faint)]">
          <Link href="/scenes" className="underline underline-offset-4">
            場面
          </Link>{" "}
          · {scene.ko}
        </p>
      )}
      {children}
    </Shell>
  );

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
      memoKey={cardKey("expression", card.id)}
      onResolved={(ok, heard) => {
        if (!run.retrying) {
          takeSlow(); // 시간은 여기서 따로 재므로 남아 있는 느림 표시는 버린다.
          review("expression", card.id, ok, heard ? "spoken" : "typed");
          recordQuizResult("expression", ok);
        }
        run.record(card.id, ok, card.expression_jp, card.translation_ko, card.expression_jp, cardKey("expression", card.id));
        if (!run.retrying) setIndex((i) => i + 1);
      }}
    />,
  );
}

function Shell({ active, pool, children }: { active: DeckKind; pool?: readonly string[]; children?: React.ReactNode }) {
  return (
    <ModePageShell
      title="瞬発"
      afterHeader={
        <>
          <div role="tablist" aria-label="표현 묶음" className="flex gap-4 min-[380px]:gap-5 mb-8 border-b border-[color:var(--line)] overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
            {(
              [
                ["survival", "/quick", "생존 표현"],
                ["shop", "/quick?set=shop", "가게·식당"],
                ["reply", "/quick?set=reply", "대답"],
                ["all", "/quick?set=all", "전체 표현"],
                ["words", "/quick?set=words", "단어"],
              ] as const
            ).map(([kind, href, label]) => (
              <Link
                key={kind}
                role="tab"
                aria-selected={active === kind}
                href={href}
                className={`hit-44 shrink-0 whitespace-nowrap inline-flex items-center min-h-[44px] py-2 -mb-px border-b-2 text-small tracking-wide ${
                  active === kind
                    ? "text-[color:var(--fg)] border-[color:var(--accent-korean)]"
                    : "text-[color:var(--fg-faint)] border-transparent hover:text-[color:var(--fg-soft)]"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
          <SpeakMission className="-mt-5 mb-6" />
          {/* 대답 연습은 점원 말과 짝이 정해져 있어 난이도로 나누지 않는다 */}
          {pool && <SubjectLevelChips subject={active === "words" ? "vocab" : "expression"} pool={pool} autoLabel="전체" />}
        </>
      }
    >
      {children}
    </ModePageShell>
  );
}
