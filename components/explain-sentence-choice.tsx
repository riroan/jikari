import { MixedScript } from "@/components/MixedScript";
import { counterReading } from "@/lib/counter-reading";
import { baseWordOf } from "@/lib/base-word";
import { ambiguousFormsOf } from "@/lib/inflect";
import { particleFrame, verbPairsOf } from "@/lib/verb-pairs";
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
  /** 빈칸의 정답 — 고른 것이 그 동사의 자·타동사 짝이면 「짝 동사」로 표시 */
  blank?: string,
): React.ReactNode | null {
  const word = stripMarkup(parseMarkup(choice));
  // 활용형은 원형과 꼴, 어간·가나 표기·명사 꼬리도 원래 단어로 (切り → 切る, ながい → 長い, 地震のため → 地震)
  const found = baseWordOf(word, vocab, vocabByWord);
  const base = found?.card;
  const conj = found?.label ? { label: found.label } : null;
  if (!base) {
    // 두 단어에서 같은 꼴이 나오면 둘 다 (通って → 通う · 다니다 / 通る · 지나가다)
    const both = ambiguousFormsOf(word, vocab);
    if (both.length === 2) {
      const label = both[0].label === both[1].label ? both[0].label : null;
      return (
        <>
          {both.map(({ card }, i) => (
            <span key={card.id}>
              {i > 0 && " / "}
              <span lang="ja" style={{ fontFamily: "var(--font-jp-serif)" }} className="text-[color:var(--fg)]">
                {card.word}
              </span>
              {card.reading !== card.word && (
                <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }} className="ml-1 text-[color:var(--fg-faint)]">
                  {card.reading}
                </span>
              )}{" "}
              · {card.koreanMeanings[0]}
            </span>
          ))}
          {label && (
            <span className="whitespace-nowrap text-[color:var(--fg-faint)]">
              {" "}
              · <MixedScript text={label} />
            </span>
          )}
        </>
      );
    }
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
  const answer = blank ? baseWordOf(blank, vocab, vocabByWord)?.card : undefined;
  const isPartner = answer ? verbPairsOf(answer, vocab).some((p) => p.id === base.id) : false;
  // 정답과 소리만 같은 다른 한자 (会った 자리에 合った, 箸 자리에 橋) — 뜻으로 한자를 골라야 한다
  const sameSound = !!answer && answer.id !== base.id && answer.word !== base.word && answer.reading === base.reading;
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
        <span className="whitespace-nowrap text-[color:var(--fg-faint)]">
          {" "}
          · <MixedScript text={conj.label} />
        </span>
      )}
      {sameSound && (
        <span className="whitespace-nowrap text-[color:var(--fg-faint)]"> · 같은 소리</span>
      )}
      {isPartner && answer && (
        <span className="whitespace-nowrap text-[color:var(--fg-faint)]">
          {" "}· 짝 동사
          {particleFrame(base, answer) && (
            <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
              {" "}
              {particleFrame(base, answer)}
            </span>
          )}
        </span>
      )}
    </>
  );
}
