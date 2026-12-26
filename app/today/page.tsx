"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { GrammarStudyBody } from "@/components/GrammarStudyBody";
import { KanjiStudyBody } from "@/components/KanjiStudyBody";
import { MixRun, type MixEntry } from "@/components/MixRun";
import { ModePageShell } from "@/components/ModePageShell";
import { PassageRun } from "@/components/PassageRun";
import { StudyCard } from "@/components/StudyCard";
import { VocabStudyBody } from "@/components/VocabStudyBody";
import { useCardsStore } from "@/lib/cards-store";
import { getGrammar, getKanji, getVocab } from "@/lib/data";
import { forecastDue } from "@/lib/forecast";
import { loadScores } from "@/lib/passage-list";
import { splitPattern } from "@/components/PatternTitle";
import { PASSAGE_GRAMMAR } from "@/lib/passage-grammar";
import { wordsInText } from "@/lib/passage-words";
import { passageById, type Passage } from "@/lib/passages";
import { jlptDifficulty } from "@/lib/rating";
import { toEntries } from "@/lib/review-entries";
import { isResting } from "@/lib/srs";
import { useStore } from "@/lib/store";
import { todayLeft, type TodayLeft, type TodayPlan, type TodayStep } from "@/lib/today";
import { moreFresh, openPlan, replacementFor, savePlan } from "@/lib/today-build";
import { useDueByKey } from "@/lib/use-due-by-key";
import { totalDue } from "@/lib/due";
import { useIsClient } from "@/lib/use-is-client";

/*
 * 오늘의 한 판(今日): 복습 → 새 카드 → 짧은 글을 버튼 하나로 이어서.
 * 새 카드 수는 복습량을 보고 앱이 정한다 (lib/today freshAllowance).
 */
export default function TodayPage() {
  const mounted = useIsClient();
  const ready = useCardsStore((s) => s.ready);
  return <ModePageShell title="今日">{mounted && ready ? <Session /> : null}</ModePageShell>;
}

type StudyItem = TodayLeft["study"][number];

/** 지금 화면. 문제 목록은 단계에 들어올 때 한 번만 뽑아 답할 때마다 흔들리지 않게 한다. */
type View =
  | { step: "review"; entries: MixEntry[] }
  | { step: "study"; items: StudyItem[] }
  | { step: "recall"; entries: MixEntry[] }
  | { step: "read"; passage: Passage }
  | { step: "done" };

const cardOf = (i: StudyItem) =>
  i.mode === "vocab" ? getVocab(i.id) : i.mode === "kanji" ? getKanji(i.id) : getGrammar(i.id);

function viewOf(plan: TodayPlan): View {
  const left = todayLeft(plan, useStore.getState().learningStates, loadScores(), Date.now());
  const review = toEntries(left.review);
  if (review.length) return { step: "review", entries: review };
  const study = left.study.filter((i) => cardOf(i));
  if (study.length) return { step: "study", items: study };
  const recall = toEntries([
    ...left.recall.map((cardId) => ({ mode: "sentence" as const, cardId })),
    ...(left.pattern ? [{ mode: "grammar" as const, cardId: left.pattern }] : []),
  ]);
  if (recall.length) return { step: "recall", entries: recall };
  const passage = left.passage ? passageById.get(left.passage) : undefined;
  return passage ? { step: "read", passage } : { step: "done" };
}

const STEP_KO: Record<TodayStep, string> = { review: "복습", fresh: "새 카드", read: "짧은 글" };
const stepOf = (v: View): TodayStep | null =>
  v.step === "done" ? null : v.step === "study" || v.step === "recall" ? "fresh" : v.step;

function Session() {
  const [plan, setPlan] = useState(() => openPlan(Date.now()));
  const [view, setView] = useState(() => viewOf(plan));
  const steps: TodayStep[] = [
    ...(plan.review.length ? (["review"] as const) : []),
    ...(plan.fresh.length ? (["fresh"] as const) : []),
    ...(plan.passage ? (["read"] as const) : []),
  ];
  const now = stepOf(view);
  const after = now ? steps[steps.indexOf(now) + 1] : undefined;
  const nextLabel = after ? `${STEP_KO[after]} →` : "마치기 →";

  const update = (p: TodayPlan) => {
    savePlan(p);
    setPlan(p);
  };
  const goOn = (p: TodayPlan = plan) => {
    setView(viewOf(p));
    window.scrollTo(0, 0);
  };
  const skip = () => {
    if (!now) return;
    const p = { ...plan, skipped: [...plan.skipped, now] };
    update(p);
    goOn(p);
  };
  /** 치운 단어 대신 다음 단어를 계획에 넣고, 이어서 넘길 카드를 돌려준다. */
  const swapKnown = (): StudyItem[] => {
    const b = replacementFor(plan);
    if (!b) return [];
    update({ ...plan, fresh: [...plan.fresh, b] });
    return [{ mode: "vocab", id: b.word }, ...(b.kanji ? [{ mode: "kanji" as const, id: b.kanji }] : [])];
  };

  /** 오늘 몫을 마친 뒤 새 카드를 조금 더. 건너뛴 새 카드가 있으면 그것부터 돌아온다. */
  const learnMore = () => {
    const skipped = plan.skipped.includes("fresh");
    const p = {
      ...plan,
      skipped: plan.skipped.filter((s) => s !== "fresh"),
      fresh: skipped && plan.fresh.length ? plan.fresh : [...plan.fresh, ...moreFresh(plan)],
    };
    update(p);
    goOn(p);
  };

  if (view.step === "done") return <Done plan={plan} steps={steps} onMore={learnMore} />;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <ol className="flex flex-wrap items-center gap-x-2 text-caption text-[color:var(--fg-faint)]" aria-label="오늘의 한 판 순서">
          {steps.map((s, i) => (
            <li key={s} aria-current={s === now ? "step" : undefined} className="flex items-center gap-2 whitespace-nowrap">
              {i > 0 && <span aria-hidden>·</span>}
              <span className={s === now ? "font-semibold text-[color:var(--fg)]" : ""}>{STEP_KO[s]}</span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={skip}
          aria-label={`${STEP_KO[now!]} 건너뛰기`}
          className="shrink-0 min-h-11 px-1 -mr-1 text-caption text-[color:var(--fg-faint)] underline decoration-[color:var(--line)] underline-offset-4 hover:text-[color:var(--fg)] transition-colors"
        >
          건너뛰기
        </button>
      </div>

      {view.step === "review" && <MixRun key="review" entries={view.entries} onExit={() => goOn()} nextLabel={nextLabel} />}
      {view.step === "study" && (
        <Study
          key={view.items[0].id}
          items={view.items}
          onKnownWord={swapKnown}
          onDone={() => {
            const p = plan.pattern && !plan.patternRead ? { ...plan, patternRead: true } : plan;
            if (p !== plan) update(p);
            goOn(p);
          }}
        />
      )}
      {view.step === "recall" && (
        <>
          <p className="text-small text-[color:var(--fg-soft)] break-keep">방금 배운 것을 문제로 떠올려 보세요.</p>
          <MixRun key="recall" entries={view.entries} onExit={() => goOn()} nextLabel={nextLabel} />
        </>
      )}
      {view.step === "read" && (
        <>
          <LearnedInPassage plan={plan} passage={view.passage} />
          <PassageRun key={view.passage.id} passage={view.passage} onDone={() => goOn()} doneLabel="마치기 →" />
        </>
      )}
    </div>
  );
}

/** 새 단어·한자·문형 카드 넘기기. 「다시 학습」한 카드는 끝에 한 번 더 나온다. */
function Study({ items, onKnownWord, onDone }: {
  items: StudyItem[];
  onKnownWord: () => StudyItem[];
  onDone: () => void;
}) {
  const [cards, setCards] = useState<(StudyItem & { again?: boolean })[]>(items);
  const [index, setIndex] = useState(0);
  const item = cards[index];
  const word = item.mode === "vocab" ? getVocab(item.id) : undefined;
  const kanji = item.mode === "kanji" ? getKanji(item.id) : undefined;
  const pattern = item.mode === "grammar" ? getGrammar(item.id) : undefined;
  const card = word ?? kanji ?? pattern;

  const step = (list: typeof cards) => {
    if (index + 1 < list.length) {
      setCards(list);
      setIndex(index + 1);
      return;
    }
    // 판정 없이 넘겨 본 카드가 남았으면 그것부터 마저
    const states = useStore.getState().learningStates;
    const unseen = list.filter((i) => i.mode !== "grammar" && !states[`${i.mode}:${i.id}`]?.lastReviewed);
    if (unseen.length === 0) return onDone();
    setCards(unseen);
    setIndex(0);
  };
  const judged = (known: boolean) => {
    const s = useStore.getState().learningStates[`${item.mode}:${item.id}`];
    if (item.mode === "vocab" && isResting(s, Date.now())) return step([...cards, ...onKnownWord()]);
    step(known || item.again ? cards : [...cards, { ...item, again: true }]);
  };

  return (
    <StudyCard
      body={
        word ? <VocabStudyBody key={word.id} card={word} />
        : kanji ? <KanjiStudyBody key={kanji.id} card={kanji} />
        : pattern ? <GrammarStudyBody key={pattern.id} card={pattern} />
        : null
      }
      speak={word?.reading}
      // 문형은 스스로 판정하지 않고, 이어지는 문제로 확인한다
      grade={item.mode === "grammar" ? undefined : { mode: item.mode, cardId: item.id, difficulty: jlptDifficulty(card) }}
      hideable
      again={item.again}
      onJudged={judged}
      position={index + 1}
      total={cards.length}
      onPrev={() => setIndex((i) => Math.max(0, i - 1))}
      onNext={() => step(cards)}
    />
  );
}

/** 글을 읽기 전에: 오늘 배운 단어와 문형 중 이 글에 나오는 것. */
function LearnedInPassage({ plan, passage }: { plan: TodayPlan; passage: Passage }) {
  const vocab = useCardsStore((s) => s.vocab);
  const words = useMemo(() => {
    const today = new Set(plan.fresh.map((b) => b.word));
    return wordsInText(passage.lines.map(([jp]) => jp).join(""), vocab, Infinity).filter((w) => today.has(w.id));
  }, [plan, passage, vocab]);
  const pattern = plan.pattern && (PASSAGE_GRAMMAR[passage.id] ?? []).includes(plan.pattern) ? getGrammar(plan.pattern) : undefined;
  const items = [...words.map((w) => w.word), ...(pattern?.type === "pattern" ? [splitPattern(pattern.pattern).jp] : [])];
  if (items.length === 0) return null;
  return (
    <p className="text-small text-[color:var(--fg-soft)] break-keep">
      오늘 배운 것이 나와요:{" "}
      <span lang="ja" className="text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-serif)" }}>
        {items.join("・")}
      </span>
    </p>
  );
}

function Done({ plan, steps, onMore }: { plan: TodayPlan; steps: TodayStep[]; onMore: () => void }) {
  const states = useStore((s) => s.learningStates);
  const due = totalDue(useDueByKey());
  const [now] = useState(() => Date.now());
  const [hasMore] = useState(() => moreFresh(plan).length > 0);
  const tomorrow = forecastDue(states, now).tomorrow;
  const rows = steps
    .filter((s) => !plan.skipped.includes(s))
    .map((s) => ({
      s,
      value:
        s === "review" ? `${plan.review.length}장`
        // 「이미 잘 알아요」로 치운 단어는 새로 배운 것으로 세지 않는다
        : s === "fresh" ? `단어 ${plan.fresh.filter((b) => !isResting(states[`vocab:${b.word}`], now)).length}개${plan.pattern ? " · 문형 1개" : ""}`
        : passageById.get(plan.passage ?? "")?.title ?? "",
    }));
  const btn = "inline-flex items-center justify-center min-h-11 px-4 text-caption tracking-tab border rounded-sm transition-colors hover:bg-[color:var(--bg-deep)]";
  return (
    <section className="flex flex-col gap-6" aria-label="오늘의 한 판 결과">
      <p role="status" className="text-em font-medium text-[color:var(--fg)] break-keep">
        {steps.length === 0 ? "오늘은 할 것이 없어요." : rows.length === 0 ? "오늘은 건너뛰었어요." : "오늘의 한 판을 마쳤어요."}
      </p>
      {rows.length > 0 && (
        <dl className="border-t border-[color:var(--line)]">
          {rows.map((r) => (
            <div key={r.s} className="flex items-baseline justify-between gap-4 border-b border-[color:var(--line)] py-3">
              <dt className="shrink-0 text-body text-[color:var(--fg-soft)]">{STEP_KO[r.s]}</dt>
              <dd className="min-w-0 text-right text-body tabular-nums text-[color:var(--fg)] break-keep">{r.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-col gap-2">
        <Link href="/" className={`${btn} border-[color:var(--fg)] text-[color:var(--fg)]`}>
          홈으로
        </Link>
        {hasMore && (
          <button type="button" onClick={onMore} className={`${btn} border-[color:var(--line)] text-[color:var(--fg-soft)]`}>
            새 카드 더 배우기 →
          </button>
        )}
        {due > 0 && (
          <Link href="/review" className={`${btn} border-[color:var(--line)] text-[color:var(--fg-soft)]`}>
            남은 복습 {due}장 →
          </Link>
        )}
      </div>
      <p className="text-caption tabular-nums text-[color:var(--fg-faint)]">내일 예정 복습 {tomorrow}장</p>
    </section>
  );
}
