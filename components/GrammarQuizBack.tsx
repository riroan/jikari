"use client";

import { splitPattern } from "@/components/PatternTitle";
import { JpNote } from "@/components/JpNote";
import { ANSWER_MARK, RubyText } from "@/components/Furigana";
import { GrammarConnection } from "./GrammarConnection";
import { ConfusableNote } from "@/components/ConfusableNote";
import { PARTICLE_INFO } from "@/lib/particle-info";
import type { GrammarCard } from "@/lib/types";

/** 문법 퀴즈 정답 면: 채운 문장 · 번역 · 문형 이름과 구조 (또는 조사 대조 규칙). 문법 퀴즈와 복습·단원 퀴즈가 함께 쓴다. */
export function GrammarQuizBack({
  card,
  filledBack,
  translation,
}: {
  card: GrammarCard;
  /** 빈칸에 정답을 [[ ]]로 채운 문장 (루비 마크업 가능) */
  filledBack: string;
  translation: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div
        className="text-h2 leading-[1.8] font-medium"
        style={{
          fontFamily: "var(--font-jp-serif)",
          color: "var(--fg)",
          letterSpacing: "-0.01em",
        }}
      >
        <RubyText text={filledBack} markProps={ANSWER_MARK} />
      </div>
      <div className="text-small text-[color:var(--fg-soft)] leading-relaxed break-keep [overflow-wrap:anywhere]">
        {translation}
      </div>
      {card.type === "pattern" && (
        <div className="mt-2 pt-3 border-t border-[color:var(--line)] flex flex-wrap items-baseline gap-x-2 text-caption text-[color:var(--fg)] break-keep [overflow-wrap:anywhere]">
          {/* 문형 이름 + 한국어 구조 — 빈칸에 들어간 꼴이 어느 문형인지 이름으로 묶어 기억한다 */}
          <span lang="ja" className="text-body text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {splitPattern(card.pattern).jp}
          </span>
          <span>{card.koreanStructure}</span>
          <span className="basis-full">
            <GrammarConnection id={card.id} />
          </span>
        </div>
      )}
      {card.type === "pattern" && (
        <ConfusableNote kind="grammar" refId={card.id} defaultOpen />
      )}
      {card.type === "particle_contrast" && (
        <div className="mt-2 pt-3 border-t border-[color:var(--line)] flex flex-col gap-1.5 text-caption text-[color:var(--fg)] break-keep [overflow-wrap:anywhere]">
          <div className="text-[color:var(--fg-soft)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {card.particles
              .map((p) => `${p} ${PARTICLE_INFO[p]?.gloss ?? ""}`.trim())
              .join("  ·  ")}
          </div>
          {/* flex 안에서 글 조각마다 줄이 갈라지지 않게 한 덩어리로 */}
          <p><JpNote text={card.rule} /></p>
        </div>
      )}
    </div>
  );
}
