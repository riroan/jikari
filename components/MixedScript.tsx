"use client";

import { Fragment } from "react";
import { phraseStarts } from "@/lib/phrase-breaks";
import { withBreaks } from "./Furigana";

/**
 * 한국어와 가나·한자가 섞인 줄 — 일본어 부분만 Noto Sans JP로.
 * break-keep 안에서는 긴 일본어 예문이 한 덩어리로 통째로 넘어가므로 어절마다 끊을 자리를 준다.
 */
export function MixedScript({ text: raw }: { text: string }) {
  // 접속 공식의 「+ で」는 +와 떨어지지 않게
  const text = raw.replace(/\+ (?=\S)/g, "+\u00a0");
  const starts = phraseStarts(text);
  const parts = text.split(/([\u3040-\u30ff\u4e00-\u9fff〜]+)/);
  const offsets = parts.map((_, i) => parts.slice(0, i).join("").length);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {withBreaks(part, starts, offsets[i])}
          </span>
        ) : (
          <Fragment key={i}>{withBreaks(part, starts, offsets[i])}</Fragment>
        ),
      )}
    </>
  );
}
