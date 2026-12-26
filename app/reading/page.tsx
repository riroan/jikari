"use client";

import { useCallback, useMemo, useState } from "react";
import { ModePageShell } from "@/components/ModePageShell";
import { EmptyCardsState } from "@/components/EmptyCardsState";
import { ReadingCard } from "@/components/ReadingCard";
import { SessionSummary } from "@/components/SessionSummary";
import { useCardsStore } from "@/lib/cards-store";
import { useStore } from "@/lib/store";
import { parseMarkup, stripMarkup } from "@/lib/jp-markup";
import { loadWeak, orderDeck, readingItems, saveWeak, updateWeak } from "@/lib/reading";
import { weightedShuffleIds } from "@/lib/deck";
import { expressionLevel } from "@/lib/expression-levels";
import { countLevels } from "@/lib/levels";
import { difficultyOfJlpt, quantizeRating, ratingOf } from "@/lib/rating";
import { useLevelPref } from "@/lib/use-level";
import { LevelChips } from "@/components/LevelChips";
import { useIsClient } from "@/lib/use-is-client";
import { useQuizRun } from "@/lib/use-quiz-run";

/*
 * 읽기 연습은 "소리 내어 읽을 수 있는가"를 스스로 채점하는 모드라 SRS(review())와
 * 퀴즈 통계를 건드리지 않는다. 엿보거나 틀린 문장은 기기 로컬 목록(localStorage)에
 * 남겨 다음 판 앞쪽에 다시 내놓는다. DB/진행 데이터 스키마는 그대로.
 */
export default function ReadingPage() {
  const [level] = useLevelPref();
  return <Reading key={level} />;
}

function Reading() {
  const mounted = useIsClient();
  const sentences = useCardsStore((s) => s.sentences);
  const earnPractice = useStore((s) => s.earnPractice);
  const expressions = useCardsStore((s) => s.expressions);
  const sentenceById = useCardsStore((s) => s.sentenceById);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [index, setIndex] = useState(0);
  const [weak, setWeak] = useState<ReadonlySet<string>>(() =>
    typeof window === "undefined" ? new Set() : loadWeak(),
  );
  const items = useMemo(() => readingItems(sentences, expressions), [sentences, expressions]);
  const [levelPref, setLevel] = useLevelPref();
  const rating = quantizeRating(ratingOf(useStore((s) => s.ratings), "sentence"));
  const levelOfItem = useCallback(
    (id: string) => sentenceById.get(id)?.jlptLevel ?? expressionLevel(id),
    [sentenceById],
  );
  const counts = useMemo(() => countLevels(items.map((i) => levelOfItem(i.id))), [items, levelOfItem]);
  const level = levelPref && counts[levelPref] ? levelPref : null;
  const [initialWeak] = useState(weak); // 판 도중 순서가 흔들리지 않게 시작 시점 목록으로만 정렬
  const deck = useMemo(
    () => {
      const ids = items.map((i) => i.id);
      if (level) return orderDeck(ids.filter((id) => levelOfItem(id) === level), initialWeak, seed);
      // 고르지 않으면 문장 레이팅 근처에서. 전에 못 읽은 문장은 레벨과 상관없이 앞에 온다.
      const near = new Set(
        weightedShuffleIds(ids, () => 1, seed, { difficultyOf: (id) => difficultyOfJlpt(levelOfItem(id)), rating }),
      );
      return orderDeck(ids.filter((id) => near.has(id) || initialWeak.has(id)), initialWeak, seed);
    },
    [items, initialWeak, seed, level, levelOfItem, rating],
  );
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const run = useQuizRun(deck.length);

  const shell = (children?: React.ReactNode) => (
    <ModePageShell title="音読" afterHeader={<LevelChips value={level} onChange={setLevel} counts={counts} />}>
      {children}
    </ModePageShell>
  );

  if (!mounted) return shell();
  if (deck.length === 0)
    return shell(<EmptyCardsState label="읽을 문장이 아직 없어요." hint="문장 카드 시드 필요" />);
  if (run.summary)
    return shell(<SessionSummary summary={run.summary} onRetry={run.retryMissed} onNext={run.next} />);

  const item = byId.get(run.retryId ?? deck[index % deck.length]);
  if (!item) return shell();
  return shell(
    <ReadingCard
      key={`${item.id}:${index}:${run.retrying}`}
      item={item}
      // 「내 메모」는 출처 카드(문장·표현) 키에 — 음독 결과는 SRS에 안 쌓아도 메모는 같은 카드 것.
      memoKey={`${sentenceById.has(item.id) ? "sentence" : "expression"}:${item.id}`}
      onResolved={(ok, peeked, heard) => {
        if (!run.retrying) {
          earnPractice(`reading:${item.id}`, ok && !peeked, false, heard && ok && !peeked);
          const next = updateWeak(weak, item.id, ok, peeked);
          setWeak(next);
          saveWeak(next);
        }
        run.record(item.id, ok && !peeked, stripMarkup(parseMarkup(item.markup)), item.ko, stripMarkup(parseMarkup(item.markup)), `${sentenceById.has(item.id) ? "sentence" : "expression"}:${item.id}`);
        if (!run.retrying) setIndex((i) => i + 1);
      }}
    />,
  );
}
