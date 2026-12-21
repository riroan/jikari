"use client";

import { RubyText } from "@/components/Furigana";
import { MixedScript } from "@/components/MixedScript";
import { useCardsStore } from "@/lib/cards-store";
import { baseWordOf } from "@/lib/base-word";
import type { SentenceCard } from "@/lib/types";

const BLANK = "＿＿＿";

/**
 * 빈칸을 채운 완성 문장 + 번역. 공부 모드 본문이자, 퀴즈에서 답한 뒤 보여 주는
 * 정답 면이다 — 선지만 눈에 남기고 넘어가지 않고 완성된 문장을 한 번 읽게 한다.
 */
export function SentenceFilled({ card }: { card: SentenceCard }) {
  const hasRuby = Boolean(card.sentenceRuby);
  const sentenceSrc = card.sentenceRuby ?? card.sentence;
  const answerSrc = card.blankRuby ?? card.blank;
  const [before, after] = sentenceSrc.split(BLANK);
  const vocab = useCardsStore((st) => st.vocab);
  // 빈칸이 활용된 꼴이면 원형과 뜻 — 食べた를 보고 食べる로 되돌려 사전처럼 잇는다.
  // 어간(取り → 取る)·명사 + 조사(健康のため → 健康)도, 그대로 쓰인 단어도 (暇 → ひま · 여가). 조사 빈칸은 제외.
  const vocabByWord = useCardsStore((st) => st.vocabByWord);
  const found = card.category === "particle" ? null : baseWordOf(card.blank, vocab, vocabByWord);
  const base = found && {
    card: found.card,
    label: found.label ?? "",
    isWord: found.card.word === card.blank || found.tail !== undefined,
  };

  return (
    <div className="flex flex-col gap-4">
      <div
        className="text-h2 leading-[1.8] font-medium"
        style={{
          fontFamily: "var(--font-jp-serif)",
          color: "var(--fg)",
          letterSpacing: "-0.01em",
        }}
      >
        {hasRuby ? <RubyText text={before ?? ""} /> : before}
        <span className="text-[color:var(--accent-progress-text)] font-semibold">
          {hasRuby ? <RubyText text={answerSrc} /> : answerSrc}
        </span>
        {after !== undefined && (hasRuby ? <RubyText text={after} /> : after)}
      </div>
      <div data-answer className="text-small text-[color:var(--fg-soft)] leading-relaxed break-keep [overflow-wrap:anywhere]">
        {card.translation}
      </div>
      {base && (
        <div className="-mt-2 flex flex-wrap items-baseline gap-x-2 text-caption text-[color:var(--fg-soft)]">
          <span className="text-[color:var(--fg-faint)]">{base.isWord ? "단어" : "원형"}</span>
          <span lang="ja" className="text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-serif)" }}>
            {base.card.word}
          </span>
          {base.card.reading !== base.card.word && (
            <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }} className="text-[color:var(--fg-faint)]">
              {base.card.reading}
            </span>
          )}
          <span data-answer>· {base.card.koreanMeanings[0]}</span>
          {base.label && (
            <span className="text-[color:var(--fg-faint)]">
              · <MixedScript text={base.label} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
