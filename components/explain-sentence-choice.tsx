import { MixedScript } from "@/components/MixedScript";
import { counterReading } from "@/lib/counter-reading";
import { baseWordOf } from "@/lib/base-word";
import { parseMarkup, stripMarkup } from "@/lib/jp-markup";
import type { VocabCard } from "@/lib/types";

/**
 * 문장 빈칸에서 고른 오답 단어가 무엇인지: "切符 きっぷ · 표", 활용형이면 원형과 꼴까지
 * "止める とめる · 세우다 · 과거형" — 止まった 자리에 止めた를 고른 이유를 뜻으로 가르게 한다.
 * 단어 카드에 없으면 null.
 */
export function explainSentenceChoice(
  vocab: readonly VocabCard[],
  vocabByWord: ReadonlyMap<string, VocabCard>,
  choice: string,
): React.ReactNode | null {
  const word = stripMarkup(parseMarkup(choice));
  // 활용형은 원형과 꼴, 어간·가나 표기·명사 꼬리도 원래 단어로 (切り → 切る, ながい → 長い, 地震のため → 地震)
  const found = baseWordOf(word, vocab, vocabByWord);
  const base = found?.card;
  const conj = found?.label ? { label: found.label } : null;
  if (!base) {
    // 단어 카드에 없는 「수 + 조수사」는 읽기만 (三冊 さんさつ)
    const counted = counterReading(word);
    return counted ? (
      <>
        <span lang="ja" style={{ fontFamily: "var(--font-jp-serif)" }} className="text-[color:var(--fg)]">
          {word}
        </span>
        <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }} className="ml-1 text-[color:var(--fg-faint)]">
          {counted}
        </span>
      </>
    ) : null;
  }
  return (
    <>
      <span lang="ja" style={{ fontFamily: "var(--font-jp-serif)" }} className="text-[color:var(--fg)]">
        {base.word}
      </span>
      {base.reading !== base.word && (
        <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }} className="ml-1 text-[color:var(--fg-faint)]">
          {base.reading}
        </span>
      )}{" "}
      · {base.koreanMeanings[0]}
      {conj && (
        <span className="text-[color:var(--fg-faint)]">
          {" "}
          · <MixedScript text={conj.label} />
        </span>
      )}
    </>
  );
}
