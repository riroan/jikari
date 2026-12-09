import type { VocabCard } from "@/lib/types";
import type { VocabDirection } from "@/lib/data";

/**
 * 틀린 선지가 실제로 어떤 단어인지: 뜻 선지면 그 뜻의 단어, 단어 선지면 그 단어의 뜻,
 * 읽기 선지면 그 읽기의 단어. 못 찾으면 null (표시 안 함).
 */
export function explainVocabChoice(
  vocab: readonly VocabCard[],
  card: VocabCard,
  direction: VocabDirection,
  choice: string,
): React.ReactNode | null {
  const jp = (v: VocabCard) => (
    <>
      <span lang="ja" style={{ fontFamily: "var(--font-jp-serif)" }} className="text-[color:var(--fg)]">
        {v.word}
      </span>
      {v.reading !== v.word && (
        <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }} className="ml-1 text-[color:var(--fg-faint)]">
          {v.reading}
        </span>
      )}
    </>
  );
  if (direction === "recognition") {
    const v = vocab.find((x) => x.id !== card.id && x.koreanMeanings.includes(choice));
    return v ? <>{choice} → {jp(v)}</> : null;
  }
  if (direction === "reading") {
    const v = vocab.find((x) => x.id !== card.id && x.reading === choice);
    return v ? <>{jp(v)} · {v.koreanMeanings[0]}</> : null;
  }
  const v = vocab.find((x) => x.id !== card.id && (x.ruby ?? x.word) === choice);
  return v ? <>{jp(v)} → {v.koreanMeanings[0]}</> : null;
}

