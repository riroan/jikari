"use client";

import { Fragment } from "react";
import { phraseBreaks } from "@/lib/phrase-breaks";
import { keepBlanks, withBreaks } from "./Furigana";

/**
 * 한국어와 가나·한자가 섞인 줄 — 일본어 부분만 Noto Sans JP로.
 * break-keep 안에서는 긴 일본어 예문이 한 덩어리로 통째로 넘어가므로 어절마다 끊을 자리를 준다.
 */
export function MixedScript({ text }: { text: string }) {
  return (
    <>
      {text.split(/([\u3040-\u30ff\u4e00-\u9fff〜]+)/).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {withBreaks(part, phraseBreaks(part), 0)}
          </span>
        ) : (
          <Fragment key={i}>{keepBlanks(part)}</Fragment>
        ),
      )}
    </>
  );
}
