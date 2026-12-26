"use client";

import { useMemo } from "react";
import Link from "next/link";
import { PatternTitle, splitPattern } from "@/components/PatternTitle";
import { JpNote } from "@/components/JpNote";
import { InfoRow } from "@/components/InfoRow";
import { StudyExamples } from "@/components/StudyExamples";
import { GrammarConnection } from "@/components/GrammarConnection";
import { ConfusableNote } from "@/components/ConfusableNote";
import { meaningWithoutFormula } from "@/lib/grammar-connection";
import { compoundWordsFor } from "@/lib/compound-verbs";
import { useCardsStore } from "@/lib/cards-store";
import { relatedPatterns } from "@/lib/grammar-lookup";
import { passagesUsing } from "@/lib/passage-grammar";
import { passageById } from "@/lib/passages";
import type { GrammarCard, GrammarPatternCard, ParticleContrastCard } from "@/lib/types";

/** 문법 공부 카드 본문 — /grammar 공부 모드와 단원 공부가 같이 쓴다. */
export function GrammarStudyBody({
  card,
  onJump,
}: {
  card: GrammarCard;
  onJump?: (id: string) => void;
}) {
  if (card.type === "pattern") return <PatternStudyBody card={card} onJump={onJump} />;
  return <ParticleStudyBody card={card} />;
}

function PatternStudyBody({
  card,
  onJump,
}: {
  card: GrammarPatternCard;
  onJump?: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <PatternTitle pattern={card.pattern} />
        <div data-answer className="text-em text-[color:var(--fg)] leading-relaxed font-medium break-keep [overflow-wrap:anywhere]">
          {card.koreanStructure}
        </div>
        <div className="flex flex-col gap-2.5">
          <GrammarConnection id={card.id} labeled />
          <InfoRow answer label="풀이">
            <span className="break-keep [overflow-wrap:anywhere]"><JpNote text={meaningWithoutFormula(card.id, card.meaningKo)} /></span>
          </InfoRow>
        </div>
      </div>

      <StudyExamples items={card.examples} />

      <RelatedPatterns card={card} onJump={onJump} />
      <ConfusableNote kind="grammar" refId={card.id} onJump={onJump} />
      <InPassages card={card} />
      <CompoundWords card={card} />
    </div>
  );
}

/** 이 문형이 쓰인 짧은 글 — 카드에서 배운 꼴을 이어진 글 속에서 다시 만난다. */
function InPassages({ card }: { card: GrammarPatternCard }) {
  const passages = passagesUsing(card.id).slice(0, 3).flatMap((id) => passageById.get(id) ?? []);
  if (!passages.length) return null;
  return (
    <div className="flex flex-col gap-1 border-t border-[color:var(--line)] pt-3" data-testid="grammar-in-passages">
      <div className="text-caption text-[color:var(--fg-faint)] tracking-label">글에서 보기</div>
      {passages.map((p) => (
        <Link
          key={p.id}
          href={`/passages?id=${p.id}`}
          // 긴 문형 이름(「〜なきゃ / 〜なくちゃ (← …)」)이면 뜻이 다음 줄로
          className="flex min-h-[44px] flex-wrap content-center items-baseline gap-x-3 gap-y-0.5 py-1.5 text-left"
        >
          <span className="text-meta text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4">{p.title}</span>
          <span className="text-caption text-[color:var(--fg-faint)]">
            {p.kind} · N{p.level}
          </span>
        </Link>
      ))}
    </div>
  );
}

/** 복합동사 문형 (〜合う) — 단어장에 있는 그 짜임의 단어 (話し合う · 助け合う …). */
function CompoundWords({ card }: { card: GrammarPatternCard }) {
  const vocab = useCardsStore((s) => s.vocab);
  const words = useMemo(() => compoundWordsFor(card.id, vocab).slice(0, 6), [card.id, vocab]);
  if (!words.length) return null;
  return (
    <div className="flex flex-col gap-1 border-t border-[color:var(--line)] pt-3" data-testid="grammar-compound-words">
      <div className="text-caption text-[color:var(--fg-faint)] tracking-label">이 짜임의 단어</div>
      {words.map((w) => (
        <div key={w.id} className="flex min-h-[32px] items-baseline gap-3">
          <span lang="ja" className="shrink-0 text-meta text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {w.word}
          </span>
          <span className="min-w-0 text-caption text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{w.koreanMeanings[0]}</span>
        </div>
      ))}
    </div>
  );
}

/** 풀이가 짚는 다른 문형 (「〜ばよかった」) — 눌러서 그 카드로 간다. */
function RelatedPatterns({ card, onJump }: { card: GrammarPatternCard; onJump?: (id: string) => void }) {
  const all = useCardsStore((s) => s.grammar);
  const related = relatedPatterns(all, card);
  if (!related.length) return null;
  return (
    <div className="flex flex-col gap-1 border-t border-[color:var(--line)] pt-3">
      <div className="text-caption text-[color:var(--fg-faint)] tracking-label">같이 보기</div>
      {related.map((p) => {
        const inner = (
          <>
            <span lang="ja" className="max-w-full text-meta text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
              {splitPattern(p.pattern).jp}
            </span>
            <span className="min-w-0 text-caption text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{p.koreanStructure}</span>
          </>
        );
        const cls = "flex min-h-[44px] items-baseline gap-3 text-left";
        // 단원 공부처럼 그 카드로 건너뛸 수 없는 곳에서는 검색으로 연다
        return onJump ? (
          <button key={p.id} type="button" onClick={() => onJump(p.id)} className={cls} aria-label={`${p.pattern} 카드로 이동`}>
            {inner}
          </button>
        ) : (
          <Link key={p.id} href={`/search?q=${encodeURIComponent(splitPattern(p.pattern).jp)}`} className={cls}>
            {inner}
          </Link>
        );
      })}
    </div>
  );
}

function ParticleStudyBody({ card }: { card: ParticleContrastCard }) {
  const [p1, p2] = card.particles;
  const group1 = card.examples.filter((e) => e.particle === p1);
  const group2 = card.examples.filter((e) => e.particle === p2);

  return (
    <div className="flex flex-col gap-6">
      <div
        className="text-[32px] font-semibold text-[color:var(--fg)]"
        style={{ fontFamily: "var(--font-jp-serif)" }}
      >
        {p1} <span className="text-[color:var(--fg-faint)] text-[24px]">vs</span> {p2}
      </div>

      <div className="-mt-3 text-meta text-[color:var(--fg)] leading-relaxed break-keep [overflow-wrap:anywhere]">
        <JpNote text={card.rule} />
      </div>

      <ParticleGroup particle={p1} items={group1} />
      <ParticleGroup particle={p2} items={group2} />
    </div>
  );
}

function ParticleGroup({
  particle,
  items,
}: {
  particle: string;
  items: ParticleContrastCard["examples"];
}) {
  return (
    <div className="flex flex-col gap-3">
      <div
        className="text-small font-medium text-[color:var(--fg-soft)]"
        style={{ fontFamily: "var(--font-jp-sans)" }}
      >
        {particle}
      </div>
      <StudyExamples items={items} />
    </div>
  );
}
