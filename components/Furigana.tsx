"use client";

import React, { createContext, useContext, useMemo } from "react";
import { parseMarkup, stripMarkup, type Segment } from "@/lib/jp-markup";
import { SHORT_MARK, splitPhrases } from "@/lib/phrase-breaks";
import { readingIsKnown, type KnownKanji } from "@/lib/furigana-known";

/**
 * Furigana ruby rendering with a global on/off switch.
 *
 * Markup handled by `lib/jp-markup.ts`:
 *   `{漢字|かんじ}`     ruby
 *   `[[pattern]]`       highlight (delegated to <PatternHighlight>)
 *
 * Global toggle via <FuriganaProvider value={boolean}>. When disabled,
 * ruby markup is stripped and only the base is shown. Highlight markup
 * is still rendered (it's a pedagogical cue, independent of furigana pref).
 *
 * DESIGN.md § 6: native <ruby>/<rt>, no external deps.
 */

const FuriganaContext = createContext<boolean>(true);
/** 「아는 한자는 후리가나 숨기기」가 켜져 있을 때만 값이 있다. */
const KnownKanjiContext = createContext<KnownKanji | null>(null);

// Only tag as Japanese when kana/kanji present (RubyText also renders Korean choices).
const JA_RE = /[぀-ヿ一-鿿]/;

export function FuriganaProvider({
  show,
  known = null,
  children,
}: {
  show: boolean;
  known?: KnownKanji | null;
  children: React.ReactNode;
}) {
  return (
    <FuriganaContext.Provider value={show}>
      <KnownKanjiContext.Provider value={known}>{children}</KnownKanjiContext.Provider>
    </FuriganaContext.Provider>
  );
}

/** Strip ruby markup, keeping only kanji portion. Preserved for back-compat. */
export function stripRuby(text: string): string {
  return stripMarkup(parseMarkup(text));
}

export function RubyText({
  text,
  className,
  rtClassName,
  /** Force show regardless of context (rare — e.g., answer reveal card back) */
  forceShow,
}: {
  text: string;
  className?: string;
  rtClassName?: string;
  forceShow?: boolean;
}) {
  const contextShow = useContext(FuriganaContext);
  const contextKnown = useContext(KnownKanjiContext);
  const show = forceShow ?? contextShow;
  // 강제로 보일 때(정답 공개 등)는 아는 한자라도 읽기를 숨기지 않는다
  const known = forceShow ? null : contextKnown;

  const segments = useMemo(() => parseMarkup(text), [text]);
  const isJa = JA_RE.test(text);
  const phrases = useMemo(() => (isJa ? splitPhrases(segments) : [segments]), [isJa, segments]);

  return (
    // 어절 머리(<wbr>)와 구두점 뒤에서만 줄을 바꾼다. 한 어절이 줄보다 길면 그 안에서 끊는다.
    <span
      className={isJa ? `break-keep [overflow-wrap:anywhere] ${className ?? ""}` : className}
      lang={isJa ? "ja" : undefined}
    >
      {phrases.map((phrase, i) => {
        const nodes = renderSegments(phrase, show, rtClassName, known);
        return (
          <React.Fragment key={i}>
            {i > 0 && <wbr />}
            {/* 루비 앞뒤에서 줄이 끊기지 않게 어절째 묶는다 (lib/phrase-breaks) */}
            {show && phrases.length > 1 && hasRuby(phrase) ? <span className="jp-phrase">{nodes}</span> : nodes}
          </React.Fragment>
        );
      })}
    </span>
  );
}

/** 빈칸 「＿＿＿」이 줄 끝에서 둘로 갈라지지 않게 — 갈라지면 빈칸이 두 개로 보인다. */
export function keepBlanks(text: string): React.ReactNode {
  if (!text.includes("＿＿")) return text;
  return text.split(/(＿{2,})/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

const hasRuby = (segs: Segment[]): boolean =>
  segs.some((s) => s.kind === "ruby" || (s.kind === "highlight" && hasRuby(s.children)));

/** 글 조각을 어절 머리마다 <wbr>로 잇는다. */
export function withBreaks(text: string, breaks: ReadonlySet<number>, start: number): React.ReactNode {
  const parts: string[] = [""];
  for (let i = 0; i < text.length; i++) {
    if (breaks.has(start + i)) parts.push("");
    parts[parts.length - 1] += text[i];
  }
  if (parts.length === 1) return keepBlanks(text);
  return parts.map((part, i) => (
    <React.Fragment key={i}>
      {i > 0 && <wbr />}
      {keepBlanks(part)}
    </React.Fragment>
  ));
}

/** Internal renderer. Walks the Segment tree and emits React nodes. */
function renderSegments(
  segments: Segment[],
  showRuby: boolean,
  rtClassName?: string,
  known: KnownKanji | null = null,
): React.ReactNode {
  return segments.map((seg, idx) => {
    if (seg.kind === "text") {
      return <span key={idx}>{keepBlanks(seg.text)}</span>;
    }
    if (seg.kind === "ruby") {
      if (!showRuby || (known && readingIsKnown(seg.base, seg.furigana, known)))
        return <span key={idx}>{seg.base}</span>;
      return (
        <ruby key={idx} style={{ rubyPosition: "over" }}>
          {seg.base}
          <rt
            className={rtClassName}
            style={{
              fontSize: "0.4em",
              // 사파리는 긴 읽기(私 わたし)만큼 본문 글자 사이를 벌린다 — 그때는 자간을 없애 덜 벌어지게
              letterSpacing: seg.furigana.length > seg.base.length * 2 ? 0 : "0.04em",
              fontWeight: 400,
            }}
          >
            {seg.furigana}
          </rt>
        </ruby>
      );
    }
    // highlight — <mark> with token color (see components/PatternHighlight)
    // 짧은 문형(だろう)은 줄 끝에서 갈라지지 않게 통째로 다음 줄로 보낸다.
    const short = stripMarkup(seg.children).length <= SHORT_MARK;
    return (
      <React.Fragment key={idx}>
        {/* 강조 바로 앞에서 줄을 바꿀 수 있게 — break-keep 안에서는 이 자리가 없으면 밖으로 넘친다 */}
        {short && <wbr />}
        <mark className={short ? "jp-highlight whitespace-nowrap" : "jp-highlight"}>
          {renderSegments(seg.children, showRuby, rtClassName, known)}
        </mark>
      </React.Fragment>
    );
  });
}

/** Single-pair convenience wrapper. Respects context toggle. */
export function Furigana({
  kanji,
  reading,
  className = "",
}: {
  kanji: string;
  reading?: string;
  className?: string;
}) {
  const show = useContext(FuriganaContext);
  if (!reading || !show) {
    return <span className={className}>{kanji}</span>;
  }
  return (
    <ruby lang="ja" className={className} style={{ rubyPosition: "over" }}>
      {kanji}
      <rt style={{ fontSize: "0.4em", letterSpacing: "0.04em" }}>{reading}</rt>
    </ruby>
  );
}

/**
 * 「아는 한자는 후리가나 숨기기」를 이 안에서만 끈다 — 단어 자체를 배우는 자리(단어
 * 공부·정답 면, 활용 표의 단어)에선 읽기가 곧 배울 거리라 남긴다.
 */
export function KeepReadings({ children }: { children: React.ReactNode }) {
  return <KnownKanjiContext.Provider value={null}>{children}</KnownKanjiContext.Provider>;
}
