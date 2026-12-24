"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChapterQuizCard } from "@/components/ChapterQuizCard";
import { SessionSummary } from "@/components/SessionSummary";
import { useQuizRun } from "@/lib/use-quiz-run";
import { useStore } from "@/lib/store";
import { useCardsStore } from "@/lib/cards-store";
import { weightedShuffleIds } from "@/lib/deck";
import { withoutRestingBy } from "@/lib/srs";
import { registerDifficulty } from "@/lib/rating";
import type {
  ChapterMember,
  ExpressionCard,
  GrammarCard,
  KanjiCard,
  SentenceCard,
  VocabCard,
} from "@/lib/types";

type AnyCard = KanjiCard | VocabCard | SentenceCard | GrammarCard | ExpressionCard;

/**
 * /chapters/[id]?mode=quiz body — owns the per-session deck state
 * (seed/epoch/index/correct-wrong tally) and dispatches each card to
 * ChapterQuizCard. Pulled out of page.tsx so the chapter detail file
 * focuses on routing/data wiring.
 *
 * Deck is box-weighted (matches /vocab et al.): box-1/2/3 cards surface
 * every epoch, box-5 only ~1/14.
 */
export function ChapterQuizDeck({
  chapterId,
  members,
  fixedOrder = false,
}: {
  chapterId: string;
  members: Array<{ member: ChapterMember; card: AnyCard }>;
  /** /review: 주어진 순서 그대로, 한 장도 빠지지 않게 (박스 가중 샘플링 생략). */
  fixedOrder?: boolean;
}) {
  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  const typingThreshold = useStore((s) => s.settings.typingThresholdBox);
  const grammarById = useCardsStore((s) => s.grammarById);

  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [epoch, setEpoch] = useState(0);
  const [index, setIndex] = useState(0);
  const [stats, setStats] = useState<{ correct: number; wrong: number }>({
    correct: 0,
    wrong: 0,
  });

  const ids = useMemo(
    () => members.map(({ member }) => `${member.mode}:${member.cardId}`),
    [members],
  );

  const deck = useMemo(() => {
    if (fixedOrder) return ids;
    // Map "{mode}:{cardId}" back to the SRS state key (grammar uses
    // the pattern:/particle: subtype prefix).
    const states = useStore.getState().learningStates;
    const stateOf = (id: string) => {
      const colonIdx = id.indexOf(":");
      const mode = id.slice(0, colonIdx);
      const cardId = id.slice(colonIdx + 1);
      if (mode === "grammar") {
        const sub = grammarById.get(cardId)?.type === "pattern" ? "pattern" : "particle";
        return states[`grammar:${sub}:${cardId}`];
      }
      return states[`${mode}:${cardId}`];
    };
    // 쉬는 익힌 카드(「다시 안 보기」 포함)는 판마다 한 번 읽어 뺀다 — 전부 쉬면 그대로.
    return weightedShuffleIds(
      withoutRestingBy(ids, stateOf),
      (id) => stateOf(id)?.box ?? 1,
      seed + epoch * 7919,
    );
  }, [ids, seed, epoch, grammarById, fixedOrder]);

  const run = useQuizRun(deck.length, undefined, undefined, false);

  const currentKey = run.retryId ?? deck[index];
  const current = members.find(
    ({ member }) => `${member.mode}:${member.cardId}` === currentKey,
  );

  if (run.summary)
    return (
      <SessionSummary
        summary={run.summary}
        onRetry={run.retryMissed}
        onNext={run.next}
      />
    );

  if (members.length === 0 || !current) {
    return (
      <div className="text-caption text-[color:var(--fg-faint)] leading-relaxed">
        이 챕터에 카드가 없습니다.{" "}
        <Link
          href={`/chapters/${chapterId}`}
          // py/-my는 줄 높이는 그대로 두고 터치 영역만 44px 가까이 넓힌다.
          className="inline-block py-3 -my-3 underline hover:text-[color:var(--fg)]"
        >
          ← 돌아가기
        </Link>
      </div>
    );
  }

  // Look up the box under the *subtyped* SRS key (grammar pattern:/particle:).
  const box = (() => {
    const m = current.member;
    let key = `${m.mode}:${m.cardId}`;
    if (m.mode === "grammar") {
      const gc = grammarById.get(m.cardId);
      if (gc) {
        key = `grammar:${gc.type === "pattern" ? "pattern" : "particle"}:${gc.id}`;
      }
    }
    const states = useStore.getState().learningStates;
    return (states[key]?.box ?? 1) as 1 | 2 | 3 | 4 | 5;
  })();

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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-caption text-[color:var(--fg-faint)] tracking-label font-medium">
        {run.retrying ? (
          <span>틀린 것 다시</span>
        ) : (
          <>
            <span>
              {index + 1} / {deck.length}
            </span>
            <span className="tabular-nums">
              ◯ {stats.correct} ・ ✕ {stats.wrong}
            </span>
          </>
        )}
      </div>

      <ChapterQuizCard
        key={`${currentKey}:${epoch}:${index}`}
        member={current.member}
        card={current.card}
        seed={seed + index + epoch * 977}
        box={box}
        typingThreshold={typingThreshold}
        onResolved={(srsMode, srsCardId, wasCorrect, answerMode) => {
          if (!run.retrying) {
            review(
              srsMode,
              srsCardId,
              wasCorrect,
              answerMode,
              srsMode === "expression"
                ? registerDifficulty(current.card as ExpressionCard)
                : undefined,
            );
            recordQuizResult(srsMode === "grammar" ? "grammar" : srsMode, wasCorrect);
            setStats((s) =>
              wasCorrect
                ? { ...s, correct: s.correct + 1 }
                : { ...s, wrong: s.wrong + 1 },
            );
          }
          const c = current.card;
          const [front, back] =
            "expression_jp" in c
              ? [c.expression_jp, c.translation_ko]
              : "kanji" in c
              ? [c.kanji, [...c.onReadings, ...c.kunReadings][0] ?? ""]
              : "word" in c
                ? [c.word, c.koreanMeanings[0] ?? ""]
                : "blank" in c
                  ? [c.sentence, c.blank]
                  : c.type === "pattern"
                    ? [c.pattern, c.koreanStructure]
                    : [c.particles.join(" / "), c.rule];
          // 요약에서 들려줄 일본어: 단어는 읽기, 문장은 채운 문장, 표현은 그대로 (한자 한 글자·문형은 없음)
          const speakText =
            "expression_jp" in c ? c.expression_jp : "word" in c ? c.reading : "blank" in c ? c.sentence.replace("＿＿＿", c.blank) : undefined;
          run.record(currentKey, wasCorrect, front, back, speakText, `${srsMode}:${srsCardId}`);
          if (!run.retrying) advance();
        }}
      />
    </div>
  );
}
