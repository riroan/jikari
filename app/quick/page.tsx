"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ModePageShell } from "@/components/ModePageShell";
import { ReplyCard } from "@/components/ReplyCard";
import { SpeakingCard } from "@/components/SpeakingCard";
import { SessionSummary } from "@/components/SessionSummary";
import { EmptyCardsState } from "@/components/EmptyCardsState";
import { useCardsStore } from "@/lib/cards-store";
import { useStore } from "@/lib/store";
import { weightedShuffleIds } from "@/lib/deck";
import { dictationReading } from "@/lib/dictation";
import { REPLY_PAIRS } from "@/lib/reply-pairs";
import { cardKey, takeSlow } from "@/lib/srs";
import { useIsClient } from "@/lib/use-is-client";
import { useQuizRun } from "@/lib/use-quiz-run";
import type { ExpressionCard } from "@/lib/types";

/**
 * 순발력 말하기(瞬発) — 한국어 상황을 보고 제한 시간 안에 일본어로 말한다.
 * 상황→표현 떠올리기는 일상표현 SRS(recall)가 재는 값 그대로라 같은 기록(mode "expression")에 쌓는다.
 */
const SECONDS = 8;
const MAX_READING = 24;

/** 「생존」 묶음: 되묻기·버티기 표현(sv…) + 같은 용도로 이미 있던 표현. */
const SURVIVAL_EXISTING = new Set(["e014", "e032", "e033", "e034", "e035", "e048", "e078", "e079", "e080"]);
const isSurvival = (id: string) => id.startsWith("sv") || SURVIVAL_EXISTING.has(id);

/**
 * 점원·직원이 하는 말(温めますか·いらっしゃいませ·満席です…) — 알아들을 말이지 내가 할 말이 아니라
 * 말하기에서만 뺀다. 듣기·표현 퀴즈에는 그대로 나온다.
 */
const STAFF_LINES = new Set([
  "e013", "e083", "e084", "e085", "e086", "e087", "e088", "e089", "e090",
  "e091", "e092", "e093", "e094", "e095", "e096", "e097", "e098", "e247", "e338",
]);

/** 「가게·식당」 묶음: 상황 설명에 가게·식당 장면 말이 들어간 표현 (점원 말은 위에서 뺀다). */
const SHOP_SCENE = /가게|식당|편의점|점원|주문|계산|메뉴|카페|술집|약국|마트|영수증|봉투/;

type DeckKind = "survival" | "shop" | "reply" | "all" | "words";

/** 단어 말하기: 뜻을 보고 단어 하나를 꺼내는 데는 표현보다 짧은 시간. */
const WORD_SECONDS = 5;

export default function QuickPage() {
  return (
    <Suspense fallback={<Shell active="survival" />}>
      <KindSwitch />
    </Suspense>
  );
}

function KindSwitch() {
  const set = useSearchParams().get("set");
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
      onResolved={(ok) => {
        if (!run.retrying) earnPractice(`reply:${id}`, ok, false);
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
  // 공부한 단어 목록이 같으면 같은 문자열 — 판 도중 복습 기록이 바뀌어도 덱을 다시 섞지 않는다.
  const seenKey = vocabIds.filter((id) => (learningStates[cardKey("vocab", id)]?.lastReviewed ?? 0) > 0).join("\n");
  const deck = useMemo(() => {
    const seen = new Set(seenKey.split("\n"));
    const ids = vocabIds.filter((id) => {
      const v = vocabById.get(id);
      return seen.has(id) && !!v && v.reading.length <= MAX_READING;
    });
    return weightedShuffleIds(ids, (id) => getBox("vocab", id), seed);
  }, [vocabIds, vocabById, seenKey, seed, getBox]);
  const run = useQuizRun(deck.length);
  const shell = (children?: React.ReactNode) => <Shell active="words">{children}</Shell>;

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
      onResolved={(ok) => {
        if (!run.retrying) {
          takeSlow();
          review("vocab", v.id, ok, "typed");
          recordQuizResult("vocab", ok);
        }
        run.record(v.id, ok, v.word, v.koreanMeanings[0] ?? "", v.reading);
        if (!run.retrying) setIndex((i) => i + 1);
      }}
    />,
  );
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
      if (STAFF_LINES.has(id)) return false;
      const c = expressionById.get(id);
      if (kind === "shop" && !(c && SHOP_SCENE.test(c.situation_ko))) return false;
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
        <div role="tablist" aria-label="표현 묶음" className="flex gap-4 min-[380px]:gap-5 mb-8 border-b border-[color:var(--line)]">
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
