"use client";

import { useCallback, useMemo, useState } from "react";
import { ToggleMark } from "@/components/Toggle";
import { ModePageShell } from "@/components/ModePageShell";
import { EmptyCardsState } from "@/components/EmptyCardsState";
import { BuildCard } from "@/components/BuildCard";
import { WriteCard } from "@/components/WriteCard";
import { SessionSummary } from "@/components/SessionSummary";
import { useCardsStore } from "@/lib/cards-store";
import { useStore } from "@/lib/store";
import { buildItems, pickDistractors, pickParticleDistractors, splitItem } from "@/lib/build-deck";
import { weightedShuffleIds } from "@/lib/deck";
import { difficultyOfJlpt, expressionDifficulty, jlptDifficulty, quantizeRating, ratingOf } from "@/lib/rating";
import { expressionLevel } from "@/lib/expression-levels";
import { countLevels } from "@/lib/levels";
import { useLevelPref } from "@/lib/use-level";
import { LevelChips } from "@/components/LevelChips";
import { knownKanjiDifficulty, useKnownKanji } from "@/lib/known-kanji";
import { stripMarkup, parseMarkup } from "@/lib/jp-markup";
import { useIsClient } from "@/lib/use-is-client";
import { useQuizRun } from "@/lib/use-quiz-run";
import { useLocalPref } from "@/lib/use-local-pref";

/*
 * 문장 만들기는 "뜻 → 일본어 산출" 연습이라 SRS(review())와 퀴즈 통계
 * (recordQuizResult)를 일부러 건드리지 않는다. 카드 박스는 "보고 아는가"를
 * 재는 값이라 조립 결과를 섞으면 오염된다. 결과는 세션 요약(run)에만 남긴다.
 */
const isStyle = (r: string): r is "assemble" | "write" => r === "assemble" || r === "write";
const isOnOff = (r: string): r is "on" | "off" => r === "on" || r === "off";

export default function BuildPage() {
  const mounted = useIsClient();
  const sentences = useCardsStore((s) => s.sentences);
  const earnPractice = useStore((s) => s.earnPractice);
  const expressions = useCardsStore((s) => s.expressions);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  // 마지막으로 고른 방식·옵션을 기기에 기억한다 (매번 다시 고르지 않게).
  const [hardPref, setHardPref] = useLocalPref("jikari-build-hard", "off", isOnOff);
  const [splitPref, setSplitPref] = useLocalPref("jikari-build-split", "off", isOnOff);
  const [style, setStyle] = useLocalPref("jikari-build-style", "assemble", isStyle);
  const hard = hardPref === "on";
  const split = splitPref === "on"; // 조사 분리 (조립 전용)
  const setHard = (v: boolean) => setHardPref(v ? "on" : "off");
  const setSplit = (v: boolean) => setSplitPref(v ? "on" : "off");
  const [assists, setAssists] = useState(0); // 힌트를 쓴 문제 수 (세션 요약 표시용, SRS 무관)
  // 판마다 한 번만 만든다: 분할 가능한 카드만, 시드 셔플.
  const all = useMemo(() => buildItems(sentences, expressions), [sentences, expressions]);
  // 작문은 조각으로 자를 필요가 없어 짧은 문장·표현도 쓴다 (너무 길면 직접 치기 힘들어 뺀다).
  const writeAll = useMemo(
    () =>
      buildItems(sentences, expressions, 1).filter((i) => {
        const n = stripMarkup(parseMarkup(i.markup)).length;
        return n >= 5 && n <= 28;
      }),
    [sentences, expressions],
  );
  // 조사 분리는 단어/조사로 풀면 3조각 이상이 되는 두 덩어리 문장도 쓴다.
  const splitAll = useMemo(
    () => buildItems(sentences, expressions, 2).filter((i) => splitItem(i).chunks.length >= 3),
    [sentences, expressions],
  );
  // 실력 띠에 맞춰 뽑는다 — 처음 온 사람의 첫 문장이 "나라 빚은 1조 엔 이상"(N1)이면 안 된다.
  const ratingTier = quantizeRating(ratingOf(useStore((s) => s.ratings), "sentence"));
  const [levelPref, setLevel] = useLevelPref();
  const sentenceById = useCardsStore((s) => s.sentenceById);
  const known = useKnownKanji();
  const pool = style === "write" ? writeAll : split ? splitAll : all;
  const levelOfItem = useCallback(
    (id: string) => sentenceById.get(id)?.jlptLevel ?? expressionLevel(id),
    [sentenceById],
  );
  const counts = useMemo(() => countLevels(pool.map((i) => levelOfItem(i.id))), [pool, levelOfItem]);
  const level = levelPref && counts[levelPref] ? levelPref : null;
  const deck = useMemo(() => {
    const items = level ? pool.filter((i) => levelOfItem(i.id) === level) : pool;
    const byId = new Map(items.map((i) => [i.id, i]));
    return weightedShuffleIds(items.map((i) => i.id), () => 1, seed, {
      difficultyOf: (id) =>
        sentenceById.has(id)
          ? knownKanjiDifficulty(jlptDifficulty(sentenceById.get(id)), byId.get(id)!.markup, known)
          : expressionDifficulty(id),
      rating: level ? difficultyOfJlpt(level) : ratingTier,
    }).map((id) => byId.get(id)!);
  }, [pool, level, levelOfItem, seed, ratingTier, sentenceById, known]);
  const run = useQuizRun(started ? deck.length : 0); // 시작 화면에서는 진행 표시를 띄우지 않게 0

  const shell = (children?: React.ReactNode) => (
    <ModePageShell title="組立">{children}</ModePageShell>
  );

  if (!mounted) return shell();
  if (deck.length === 0)
    return shell(<EmptyCardsState label="만들 문장이 아직 없어요." hint="문장 카드 시드 필요" />);
  if (!started)
    return shell(
      <Start
        style={style}
        onStyle={setStyle}
        split={split}
        onSplit={setSplit}
        hard={hard}
        onHard={setHard}
        levels={<LevelChips value={level} onChange={setLevel} counts={counts} className="" />}
        onStart={() => setStarted(true)}
      />,
    );
  if (run.summary)
    return shell(
      <SessionSummary
        summary={run.summary}
        breakdown={assists > 0 ? `힌트 ${assists}회` : undefined}
        onRetry={run.retryMissed}
        onNext={() => { setAssists(0); run.next(); }}
      />,
    );

  const item = run.retryId
    ? deck.find((d) => d.id === run.retryId)
    : deck[index % deck.length];
  if (!item) return shell();
  const onResolved = (ok: boolean, assisted: boolean) => {
    if (assisted) setAssists((a) => a + 1);
    // SRS는 안 건드리지만 포인트는 쌓는다 (작문 = 직접 입력, 조립 = 선택형).
    if (!run.retrying) earnPractice(`build:${item.id}`, ok && !assisted, style === "write");
    run.record(item.id, ok, item.ko, stripMarkup(parseMarkup(item.markup)), stripMarkup(parseMarkup(item.markup)), memoKey);
    if (!run.retrying) setIndex((i) => i + 1);
  };
  const key = `${item.id}:${index}:${run.retrying}`;
  // 「내 메모」는 출처 카드(문장·표현) 키에 단다 — 조립 결과는 SRS에 안 쌓아도 메모는 같은 카드 것.
  const memoKey = `${sentenceById.has(item.id) ? "sentence" : "expression"}:${item.id}`;
  if (style === "write") return shell(<WriteCard key={key} item={item} memoKey={memoKey} onResolved={onResolved} />);
  const tiles = split ? splitItem(item) : item;
  const distractors = [
    ...(split ? pickParticleDistractors(tiles, seed + index) : []),
    ...(hard ? pickDistractors(item, all, seed + index) : []),
  ];
  return shell(
    <BuildCard
      key={key}
      item={tiles}
      seed={seed + index}
      distractors={distractors.length ? distractors : undefined}
      memoKey={memoKey}
      onResolved={onResolved}
    />,
  );
}

function Start({
  style,
  onStyle,
  split,
  onSplit,
  hard,
  onHard,
  levels,
  onStart,
}: {
  style: "assemble" | "write";
  onStyle: (s: "assemble" | "write") => void;
  split: boolean;
  onSplit: (v: boolean) => void;
  hard: boolean;
  onHard: (h: boolean) => void;
  levels: React.ReactNode;
  onStart: () => void;
}) {
  const seg = (v: "assemble" | "write", label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={style === v}
      onClick={() => onStyle(v)}
      className={`flex-1 min-h-[44px] border-b-2 text-body transition-colors ${
        style === v
          ? "border-[color:var(--accent-korean)] text-[color:var(--fg)]"
          : "border-transparent text-[color:var(--fg-faint)]"
      }`}
    >
      {label}
    </button>
  );
  const toggle = (on: boolean, set: (v: boolean) => void, title: string, desc: string) => (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => set(!on)}
      className="flex items-center justify-between gap-3 min-h-[44px] border-b border-[color:var(--line)] py-2 text-left"
    >
      <span>
        <span className="block text-body text-[color:var(--fg)]">{title}</span>
        <span className="block text-caption text-[color:var(--fg-faint)]">{desc}</span>
      </span>
      <ToggleMark checked={on} />
    </button>
  );
  return (
    <div className="flex flex-col gap-8">
      <div role="tablist" aria-label="방식" className="flex gap-5 border-b border-[color:var(--line)]">
        {seg("assemble", "조립")}
        {seg("write", "작문")}
      </div>
      <section aria-labelledby="build-level">
        <h2 id="build-level" className="text-xs tracking-label font-medium text-[color:var(--fg-faint)] mb-2">
          난이도
        </h2>
        {levels}
      </section>
      {style === "assemble" && (
        <div className="flex flex-col">
          {toggle(split, onSplit, "조사 분리", "단어와 조사를 따로 놓아요")}
          {toggle(hard, onHard, "어려움", "쓰지 않는 조각이 섞여요")}
        </div>
      )}
      <button
        type="button"
        onClick={onStart}
        className="w-full min-h-[56px] bg-[color:var(--accent-progress)] text-[color:var(--on-progress)] rounded-sm text-body font-semibold active:opacity-80 transition-opacity"
      >
        시작
      </button>
    </div>
  );
}
