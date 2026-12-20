"use client";

import { useState } from "react";
import Link from "next/link";
import { KanjiStrokes } from "@/components/KanjiStrokes";
import { SinoKoreanHint } from "@/components/SinoKoreanHint";
import { useCardsStore } from "@/lib/cards-store";
import { wordsWithKanji } from "@/lib/kanji-words";
import { RADICAL_NAME_KO, partsOf, sharingParts, soundSeries } from "@/lib/kanji-parts";
import { speak } from "@/lib/tts";
import type { KanjiCard, VocabCard } from "@/lib/types";

/*
 * 한자 정답 면과 그 조각들 — 한자 퀴즈·공부, 복습·단원·혼합 퀴즈가 함께 쓴다.
 */

/**
 * 구성: 한 단계 아래 부품(語 = 言 + 吾)과, 같은 부품을 쓰는 덱의 다른 한자.
 * 부품 데이터는 KanjiVG (CC BY-SA 3.0) — lib/kanji-parts.
 */
export function KanjiPartsRow({ kanji }: { kanji: string }) {
  const kanjiIds = useCardsStore((s) => s.kanjiIds);
  const kanjiById = useCardsStore((s) => s.kanjiById);
  const parts = partsOf(kanji);
  const kin = sharingParts(kanji, kanjiIds);
  const self = kanjiById.get(kanji);
  const series = self ? soundSeries(self, kanjiById, kanjiIds) : [];
  if (parts.length === 0) return null;
  const serif = { fontFamily: "var(--font-jp-serif)" } as const;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline gap-3">
        <span className="shrink-0 px-1.5 py-0.5 rounded-sm border border-[color:var(--line)] bg-[color:var(--bg-deep)] text-tiny text-[color:var(--fg-faint)]">
          구성
        </span>
        <span className="flex flex-wrap items-baseline gap-x-1 text-body text-[color:var(--fg)]">
          {parts.map((p, i) => {
            // 부품의 뜻: 한자 카드가 있으면 그 훈음, 없으면 부수 이름
            const card = kanjiById.get(p);
            const gloss = card ? `${card.koreanMeaning} ${card.koreanSound[0] ?? ""}`.trim() : RADICAL_NAME_KO[p];
            return (
              <span key={`${p}${i}`} className="inline-flex items-baseline gap-1">
                {i > 0 && <span className="text-[color:var(--fg-faint)]">+</span>}
                <span lang="ja" style={serif}>
                  {p}
                </span>
                {gloss && <span className="text-tiny text-[color:var(--fg-faint)]">{gloss}</span>}
              </span>
            );
          })}
        </span>
      </div>
      {kin.length > 0 && (
        <div className="flex items-baseline gap-3">
          <span className="shrink-0 px-1.5 py-0.5 rounded-sm border border-[color:var(--line)] text-tiny text-[color:var(--fg-faint)]">
            같은 부품
          </span>
          <span lang="ja" className="flex flex-wrap gap-x-1 text-body text-[color:var(--fg-soft)]" style={serif}>
            {kin.map((k) => (
              // 눌러서 그 한자를 검색으로 바로 본다
              <Link
                key={k}
                href={`/search?q=${encodeURIComponent(k)}`}
                onClick={(e) => e.stopPropagation()}
                className="hit-44 inline-flex items-center justify-center min-w-[32px] min-h-[32px] underline decoration-[color:var(--line)] underline-offset-4 hover:text-[color:var(--fg)]"
              >
                {k}
              </Link>
            ))}
          </span>
        </div>
      )}
      {series.length > 0 && (
        // 소리 부품 계열 — 같은 부품·같은 음독 (晴 → せい 青·清·精). 처음 보는 한자의 음을 짐작하는 단서.
        <div data-answer className="flex items-baseline gap-3">
          <span className="shrink-0 px-1.5 py-0.5 rounded-sm border border-[color:var(--line)] text-tiny text-[color:var(--fg-faint)]">
            같은 소리
          </span>
          <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {series.map((g) => (
              <span key={g.reading} className="inline-flex items-baseline gap-1.5">
                <span lang="ja" className="text-caption text-[color:var(--fg-soft)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                  {g.reading}
                </span>
                <span lang="ja" className="flex flex-wrap gap-x-1 text-body text-[color:var(--fg-soft)]" style={serif}>
                  {g.kanji.map((k) => (
                    <Link
                      key={k}
                      href={`/search?q=${encodeURIComponent(k)}`}
                      onClick={(e) => e.stopPropagation()}
                      className="hit-44 inline-flex items-center justify-center min-w-[32px] min-h-[32px] underline decoration-[color:var(--line)] underline-offset-4 hover:text-[color:var(--fg)]"
                    >
                      {k}
                    </Link>
                  ))}
                </span>
              </span>
            ))}
          </span>
        </div>
      )}
    </div>
  );
}

const WORDS_PER_PAGE = 3;

/** 예시 단어: JLPT 배지 · 단어 · 읽기 · 뜻. 3개씩 넘겨 보고, 줄을 누르면 발음한다. */
export function WordPager({ words }: { words: readonly VocabCard[] }) {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(words.length / WORDS_PER_PAGE);
  const shown = words.slice(page * WORDS_PER_PAGE, page * WORDS_PER_PAGE + WORDS_PER_PAGE);
  const arrow =
    "inline-flex items-center justify-center min-w-[44px] min-h-[36px] text-[color:var(--fg-soft)] disabled:opacity-30";
  return (
    <div className="border border-[color:var(--line)] rounded-sm">
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 border-b border-[color:var(--line)]">
          <button type="button" className={arrow} aria-label="이전 단어" disabled={page === 0} onClick={(e) => { e.stopPropagation(); setPage(page - 1); }}>
            ‹
          </button>
          <span className="text-caption tabular-nums text-[color:var(--fg-soft)]">
            {page + 1} / {pages}
          </span>
          <button type="button" className={arrow} aria-label="다음 단어" disabled={page >= pages - 1} onClick={(e) => { e.stopPropagation(); setPage(page + 1); }}>
            ›
          </button>
        </div>
      )}
      <ul className="m-0 p-0 list-none">
        {shown.map((w) => (
          <li key={w.id} className="border-b last:border-b-0 border-[color:var(--line)]">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                speak(w.reading);
              }}
              aria-label={`${w.word} 발음 듣기`}
              className="w-full min-h-[48px] px-3 py-2 flex items-center gap-3 text-left hover:bg-[color:var(--bg-deep)] transition-colors"
            >
              <span
                className={`shrink-0 w-8 text-center px-1 py-0.5 rounded-sm border text-tiny tabular-nums ${
                  w.jlptLevel >= 4
                    ? "border-[color:var(--accent-progress)] text-[color:var(--accent-progress-text)]"
                    : "border-[color:var(--accent-korean)] text-[color:var(--accent-korean)]"
                }`}
              >
                N{w.jlptLevel}
              </span>
              <span lang="ja" className="min-w-0 flex-1 flex items-baseline gap-2 truncate">
                <span className="text-body text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-serif)" }}>
                  {w.word}
                </span>
                <span data-answer className="text-small text-[color:var(--fg-faint)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                  {w.reading}
                </span>
              </span>
              <span data-answer className="shrink-0 text-small text-[color:var(--fg-soft)]">
                {w.koreanMeanings[0]}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * 音/訓 한 줄. 첫 읽기가 대표 — 진하게 두고 나머지는 흐리게 깐다.
 * 퀴즈가 정답으로 묻는 것도 항상 readings[0]이라 (lib/data.ts) 강조가 그것과
 * 일치한다. 나머지를 지우지 않는 건 뒷면이 답을 확인하는 면이기 때문.
 */
function ReadingRow({
  label,
  readings,
}: {
  label: string;
  readings: readonly string[];
}) {
  if (readings.length === 0) return null;
  const [primary, ...rest] = readings;
  return (
    <div className="flex gap-3.5 items-baseline">
      <span className="text-caption text-[color:var(--fg-faint)] tracking-label w-14 shrink-0 font-medium">
        {label}
      </span>
      <span className="text-body">
        <span className="text-[color:var(--fg)]">{primary}</span>
        {rest.length > 0 && (
          <span className="text-[color:var(--fg-faint)]">
            {" ・ "}
            {rest.join(" ・ ")}
          </span>
        )}
      </span>
    </div>
  );
}

export function KanjiBack({ card }: { card: KanjiCard }) {
  // 정답 면에도 이 한자가 들어간 단어 3개 — 읽기가 실제 단어에서 어떻게 쓰이는지 바로 이어 본다.
  const vocab = useCardsStore((s) => s.vocab);
  const words = wordsWithKanji(card.kanji, vocab, 3);
  return (
    <div
      className="flex flex-col gap-4 text-[color:var(--fg-soft)]"
      style={{ fontFamily: "var(--font-jp-sans)" }}
    >
      <div
        className="text-hero leading-none font-semibold"
        style={{
          fontFamily: "var(--font-jp-serif)",
          color: "var(--fg)",
          letterSpacing: "-0.02em",
        }}
      >
        {card.kanji}
      </div>
      <div className="flex flex-col gap-1.5 pl-1">
        <ReadingRow label="音 음독" readings={card.onReadings} />
        <ReadingRow label="訓 훈독" readings={card.kunReadings} />
        <div className="mt-2 pt-2 border-t border-dashed border-[color:var(--line)] flex gap-2.5 items-baseline">
          <span
            className="text-xs font-semibold tracking-[0.1em] text-[color:var(--accent-korean)]"
            style={{ fontFamily: "var(--font-jp-serif)" }}
          >
            韓
          </span>
          <span className="text-small text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">
            {card.koreanMeaning} {card.koreanSound[0]}
            {card.koreanSound.length > 1 && (
              <span className="text-[color:var(--fg-faint)]">
                ·{card.koreanSound.slice(1).join("·")}
              </span>
            )}
            {card.koreanHanja !== card.kanji && (
              <span className="ml-2 text-[color:var(--fg-faint)] text-xs">
                ({card.koreanHanja})
              </span>
            )}
          </span>
        </div>
        <SinoKoreanHint koreanSound={card.koreanSound} onReadings={card.onReadings} />
        <div className="mt-2 flex flex-col gap-2">
          <KanjiPartsRow kanji={card.kanji} />
          <KanjiStrokes kanji={card.kanji} />
        </div>
        {words.length > 0 && (
          <div className="mt-2">
            <WordPager words={words} />
          </div>
        )}
      </div>
    </div>
  );
}
