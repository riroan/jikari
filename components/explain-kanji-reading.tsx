import type { KanjiCard } from "@/lib/types";
import { explainKanjiReading } from "@/lib/kanji-reading-explain";

/**
 * 한자 읽기 오답 설명 한 줄: 이 한자의 다른 종류 읽기면 "— 이 한자의 훈독이에요",
 * 아니면 "せい → 生・正・青". 해당 없으면 null.
 */
export function explainKanjiReadingChoice(
  all: readonly KanjiCard[],
  card: KanjiCard,
  asked: "on" | "kun",
  choice: string,
): React.ReactNode | null {
  const note = explainKanjiReading(all, card, asked, choice);
  if (!note) return null;
  return (
    <>
      <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>{choice}</span>
      {note.kind === "other-type" ? (
        <> — 이 한자의 {note.label}이에요</>
      ) : (
        <>
          {" "}→{" "}
          <span lang="ja" style={{ fontFamily: "var(--font-jp-serif)" }} className="text-[color:var(--fg)]">
            {note.kanji.join("・")}
          </span>
        </>
      )}
    </>
  );
}
