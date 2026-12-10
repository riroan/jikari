"use client";

import { RubyText } from "@/components/Furigana";
import { MixedScript } from "@/components/MixedScript";

const READING = /([一-鿿々]+)\(([぀-ゟ]+)\)/;

/**
 * 한국어 설명 속 일본어: 「漢字(かな)」로 적힌 읽기는 후리가나로, 나머지 일본어는 일본어 폰트로.
 * 예) 一人(ひとり)만 특수 → 一人 위에 ひとり
 */
export function JpNote({ text }: { text: string }) {
  const parts = text.split(new RegExp(READING.source, "g"));
  // split with 2 groups: [text, kanji, kana, text, kanji, kana, ...]
  const out: React.ReactNode[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) out.push(<MixedScript key={`t${i}`} text={parts[i]} />);
    if (i + 2 < parts.length)
      out.push(
        <span key={`r${i}`} lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
          <RubyText text={`{${parts[i + 1]}|${parts[i + 2]}}`} forceShow />
        </span>,
      );
  }
  return <>{out}</>;
}
