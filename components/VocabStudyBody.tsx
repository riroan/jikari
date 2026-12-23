"use client";

import { fitFontSize } from "@/lib/fit-text";
import { useMemo } from "react";
import Link from "next/link";
import { KeepReadings, RubyText } from "@/components/Furigana";
import { SpeakButton } from "@/components/SpeakButton";
import { findExamples, getExampleIndex } from "@/lib/examples";
import { koreanReadingOfWord } from "@/lib/sino-korean";
import { relatedByKanji } from "@/lib/kanji-words";
import { counterIrregulars } from "@/lib/counter-reading";
import { particleFrame, verbPairsOf } from "@/lib/verb-pairs";
import { homophonesOf } from "@/lib/homophones";
import { conjugate } from "@/lib/conjugation";
import { conjugateAdj } from "@/lib/adjective";
import { useCardsStore } from "@/lib/cards-store";
import { CompoundLine } from "@/components/CompoundLine";
import { WordInPassages } from "@/components/WordInPassages";
import { ConfusableNote } from "@/components/ConfusableNote";
import type { VocabCard } from "@/lib/types";

/** 단어 공부 카드 본문 — /vocab 공부 모드와 오늘의 한 판(/today)이 같이 쓴다. */
export function VocabStudyBody({ card }: { card: VocabCard }) {
  const kanjiById = useCardsStore((st) => st.kanjiById);
  // 뜻과 똑같으면(病院 → 병원) 같은 말을 두 번 쓰는 셈이라 숨긴다.
  const koreanReadingRaw = koreanReadingOfWord(card.word, kanjiById);
  // 단어 안의 한자마다 훈음 (중복 글자는 한 번만)
  const kanjiGloss = [...new Set([...card.word])]
    .map((ch) => {
      const k = kanjiById.get(ch);
      return k ? { ch, gloss: `${k.koreanMeaning} ${k.koreanSound[0] ?? ""}`.trim() } : null;
    })
    .filter((g): g is { ch: string; gloss: string } => g !== null);
  const koreanReading =
    koreanReadingRaw && !card.koreanMeanings.some((m) => m.replace(/\s/g, "") === koreanReadingRaw) ? koreanReadingRaw : null;
  const basicForms = basicFormsOf(card);
  const vocab = useCardsStore((s) => s.vocab);
  const pairs = useMemo(() => verbPairsOf(card, vocab), [card, vocab]);
  const homophones = useMemo(() => homophonesOf(card, vocab), [card, vocab]);
  const counter = counterIrregulars(card.word);
  const related = useMemo(
    () => relatedByKanji(card, vocab).filter((w) => !pairs.includes(w) && !homophones.some((h) => h.word === w.word)),
    [card, vocab, pairs, homophones],
  );
  const sentences = useCardsStore((s) => s.sentences);
  const expressions = useCardsStore((s) => s.expressions);
  const examples = useMemo(
    () => findExamples(card, getExampleIndex(sentences, expressions)),
    [card, sentences, expressions],
  );
  return (
    <div className="flex flex-col gap-6">
      <VocabBack card={card} />
      {koreanReading && (
        // 한자어의 한국 한자음 — 학생 ↔ がくせい처럼 소리 대응을 잡는 단서
        <div data-answer className="-mt-3 flex items-baseline gap-2.5">
          <span
            className="text-xs font-semibold tracking-[0.1em] text-[color:var(--accent-korean)]"
            style={{ fontFamily: "var(--font-jp-serif)" }}
          >
            韓
          </span>
          <span className="text-small text-[color:var(--fg-soft)]">{koreanReading}</span>
        </div>
      )}
      {kanjiGloss.length > 0 && (
        // 글자별 한자 훈음 (病 병 병 · 院 집 원) — 단어 뜻을 한자로 쪼개 보는 단서
        <div data-answer className="-mt-2 flex flex-wrap gap-x-3 gap-y-1 text-caption text-[color:var(--fg-soft)]">
          {kanjiGloss.map((g) => (
            <span key={g.ch} className="inline-flex items-baseline gap-1">
              {/* 누르면 그 한자로 검색 (한자 카드·그 한자를 쓰는 단어) */}
              <Link
                href={`/search?q=${encodeURIComponent(g.ch)}`}
                onClick={(e) => e.stopPropagation()}
                lang="ja"
                className="text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4"
                style={{ fontFamily: "var(--font-jp-serif)" }}
              >
                {g.ch}
              </Link>
              <span>{g.gloss}</span>
            </span>
          ))}
        </div>
      )}
      {basicForms.length > 0 && (
        // 동사·형용사의 기본 활용 — 단어를 외울 때 꼴이 바뀌는 모습도 함께 본다
        <div className="-mt-2 flex items-baseline gap-2.5 text-caption">
          <span className="shrink-0 text-[color:var(--fg-faint)]">활용</span>
          <span lang="ja" className="flex flex-wrap gap-x-1 text-[color:var(--fg-soft)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {basicForms.map((f, i) => (
              <span key={f} className="whitespace-nowrap">
                {f}
                {i < basicForms.length - 1 && <span className="text-[color:var(--fg-faint)]"> ·</span>}
              </span>
            ))}
          </span>
        </div>
      )}
      {pairs.length > 0 && (
        // 자동사·타동사 짝 (閉まる ↔ 閉める) — 한국어로는 한 단어라 헷갈리기 쉬워 나란히 본다
        <div className="-mt-2 flex items-baseline gap-2.5 text-caption">
          <span className="shrink-0 text-[color:var(--fg-faint)]">짝 동사</span>
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {pairs.map((w) => (
              <span key={w.id} className="inline-flex items-baseline gap-1 whitespace-nowrap">
                {/* 타동사는 〜を, 자동사는 〜が — 짝 안에서 무엇을 쓰는지가 요점 (窓が開く / 窓を開ける) */}
                {particleFrame(w, card) && (
                  <span lang="ja" className="text-[color:var(--fg-faint)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                    {particleFrame(w, card)}
                  </span>
                )}
                <Link
                  href={`/search?q=${encodeURIComponent(w.word)}`}
                  onClick={(e) => e.stopPropagation()}
                  lang="ja"
                  className="text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4"
                  style={{ fontFamily: "var(--font-jp-serif)" }}
                >
                  {w.word}
                </Link>
                <span data-answer className="text-[color:var(--fg-soft)]">{w.koreanMeanings[0]}</span>
              </span>
            ))}
            {particleFrame(card, pairs[0]) && (
              <span className="whitespace-nowrap text-[color:var(--fg-faint)]">
                이 말은{" "}
                <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
                  {particleFrame(card, pairs[0])}
                </span>
              </span>
            )}
          </span>
        </div>
      )}
      {homophones.length > 0 && (
        // 같은 소리 다른 단어 (暑い · 熱い · 厚い) — 들어서는 못 가르고 쓸 때는 한자를 골라야 한다
        <div className="-mt-2 flex items-baseline gap-2.5 text-caption" data-testid="homophones">
          <span className="shrink-0 text-[color:var(--fg-faint)]">같은 소리</span>
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {homophones.map((w) => (
              <span key={w.id} className="inline-flex items-baseline gap-1 whitespace-nowrap">
                <Link
                  href={`/search?q=${encodeURIComponent(w.word)}`}
                  onClick={(e) => e.stopPropagation()}
                  lang="ja"
                  className="text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4"
                  style={{ fontFamily: "var(--font-jp-serif)" }}
                >
                  {w.word}
                </Link>
                <span data-answer className="text-[color:var(--fg-soft)]">{w.koreanMeanings[0]}</span>
              </span>
            ))}
          </span>
        </div>
      )}
      {counter && (
        // 조수사는 1~10 중 소리가 바뀌는 수만 외우면 된다 (本: いっぽん · さんぼん · ろっぽん …)
        <div data-answer className="-mt-2 flex items-baseline gap-2.5 text-caption">
          <span className="shrink-0 text-[color:var(--fg-faint)]">
            조수사{" "}
            <span lang="ja" style={{ fontFamily: "var(--font-jp-serif)" }}>
              {counter.counter}
            </span>
          </span>
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {counter.items.map(({ n, reading }) => (
              <span key={n} className="inline-flex items-baseline gap-1 whitespace-nowrap">
                <span className="tabular-nums text-[color:var(--fg-faint)]">{n}</span>
                <span lang="ja" className="text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                  {reading}
                </span>
              </span>
            ))}
          </span>
        </div>
      )}
      {related.length > 0 && (
        // 같은 한자를 쓰는 다른 단어 — 아는 단어에 걸어 기억한다. 누르면 그 단어를 검색으로 본다.
        <div className="-mt-2 flex items-baseline gap-2.5 text-caption">
          <span className="shrink-0 text-[color:var(--fg-faint)]">같은 한자</span>
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {related.map((w) => (
              <span key={w.id} className="inline-flex items-baseline gap-1 whitespace-nowrap">
                <Link
                  href={`/search?q=${encodeURIComponent(w.word)}`}
                  onClick={(e) => e.stopPropagation()}
                  lang="ja"
                  className="text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4"
                  style={{ fontFamily: "var(--font-jp-serif)" }}
                >
                  {w.word}
                </Link>
                <span data-answer className="text-[color:var(--fg-soft)]">{w.koreanMeanings[0]}</span>
              </span>
            ))}
          </span>
        </div>
      )}
      {examples.length > 0 && (
        <ul className="border-t border-[color:var(--line)]">
          {examples.map((ex, i) => (
            <li
              key={`${ex.plain}:${i}`}
              className="flex items-center gap-2 py-3 border-b border-[color:var(--line)]"
            >
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <span
                  lang="ja"
                  className="text-[18px] leading-loose"
                  style={{ fontFamily: "var(--font-jp-sans)", color: "var(--fg)" }}
                >
                  <RubyText text={ex.ruby} />
                </span>
                <span data-answer className="text-small text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{ex.ko}</span>
              </div>
              <SpeakButton text={ex.plain} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function VocabBack({ card }: { card: VocabCard }) {
  return (
    <div className="flex flex-col gap-3">
      <div style={{ containerType: "inline-size" }}>
        <div
          className="leading-tight font-semibold"
          style={{
            fontSize: fitFontSize(56, card.word, 28),
            fontFamily: "var(--font-jp-serif)",
            color: "var(--fg)",
            letterSpacing: "-0.02em",
          }}
        >
          {card.ruby ? <KeepReadings><RubyText text={card.ruby} /></KeepReadings> : card.word}
        </div>
      </div>
      {!card.ruby && card.reading !== card.word && (
        <div
          data-answer
          className="text-[16px] text-[color:var(--fg-faint)]"
          style={{ fontFamily: "var(--font-jp-sans)" }}
        >
          {card.reading}
        </div>
      )}
      <div data-answer className="text-em text-[color:var(--fg)] leading-relaxed font-medium mt-1 break-keep [overflow-wrap:anywhere]">
        {card.koreanMeanings.join(", ")}
      </div>
      <CompoundLine card={card} />
      <WordInPassages card={card} />
      <ConfusableNote kind="vocab" refId={card.word} />
    </div>
  );
}

/** 공부 카드에 붙일 기본 활용 (한자 표기로 — 가린 읽기가 새지 않게). 활용 안 되면 []. */
function basicFormsOf(card: VocabCard): string[] {
  const out: string[] = [];
  try {
    if (card.verbGroup && card.verbGroup !== "not_verb") {
      const g = card.verbGroup;
      for (const f of ["masu", "te", "ta", "nai"] as const) out.push(conjugate(card.word, g, f));
    } else if (card.adjGroup && card.adjGroup !== "not_adj") {
      const g = card.adjGroup;
      for (const f of ["negative", "past", "te"] as const) out.push(conjugateAdj(card.word, g, f));
    }
  } catch {
    return [];
  }
  return out;
}
