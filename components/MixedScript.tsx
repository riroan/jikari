"use client";

import { Fragment } from "react";
import { keepBlanks } from "./Furigana";

/** 한국어와 가나·한자가 섞인 줄 — 일본어 부분만 Noto Sans JP로. */
export function MixedScript({ text }: { text: string }) {
  return (
    <>
      {text.split(/([\u3040-\u30ff\u4e00-\u9fff〜]+)/).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>{part}</span>
        ) : (
          <Fragment key={i}>{keepBlanks(part)}</Fragment>
        ),
      )}
    </>
  );
}
