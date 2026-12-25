import { MixedScript } from "@/components/MixedScript";
import { falseFriendOf } from "@/lib/false-friends";
import type { VocabCard } from "@/lib/types";
import type { VocabDirection } from "@/lib/data";
import { normalizeJapanese } from "@/lib/normalize";
import { particleFrame, verbPairsOf } from "@/lib/verb-pairs";
import { confusableFor } from "@/lib/confusables";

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
  // 고른 것이 이 동사의 자·타동사 짝이면 그렇다고 (止まる를 물었는데 止める) — 뜻 차이가 요점
  const partner = (v: VocabCard) =>
    verbPairsOf(card, vocab).some((p) => p.id === v.id) ? (
      <span className="whitespace-nowrap text-[color:var(--fg-faint)]">
        {" "}· 짝 동사
        {particleFrame(v, card) && (
          <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {" "}
            {particleFrame(v, card)}
          </span>
        )}
      </span>
    ) : (
      nuance(v)
    );
  // 헷갈리는 단어 쌍(借りる를 물었는데 貸す)이면 그 단어 쪽의 차이 한 줄
  const nuance = (v: VocabCard) => {
    const view = confusableFor("vocab", card.word);
    return view && view.other.ref === v.word ? (
      <span className="text-[color:var(--fg-faint)]"> · 헷갈리는 짝 — {view.other.diff}</span>
    ) : null;
  };
  if (direction === "recognition") {
    const friend = falseFriendOf(card.word);
    if (friend?.ko === choice) return <MixedScript text={friend.note} />;
    const v = vocab.find((x) => x.id !== card.id && x.koreanMeanings.includes(choice));
    return v ? <>{choice} → {jp(v)}{partner(v)}</> : null;
  }
  // 선지는 원문 그대로, 타이핑은 가나로 정규화해서 비교 (カタカナ로 쳐도 같은 단어).
  const kana = normalizeJapanese(choice);
  if (direction === "reading") {
    const v = vocab.find((x) => x.id !== card.id && (x.reading === choice || normalizeJapanese(x.reading) === kana));
    return v ? <>{jp(v)} · {v.koreanMeanings[0]}</> : null;
  }
  const v = vocab.find(
    (x) => x.id !== card.id && ((x.ruby ?? x.word) === choice || x.word === choice || normalizeJapanese(x.reading) === kana),
  );
  // 같은 소리 다른 한자 (덥다를 물었는데 熱い) — 읽기로는 못 가르니 한자 뜻이 요점
  const sameSound = v && v.reading === card.reading && v.word !== card.word && (
    <span className="whitespace-nowrap text-[color:var(--fg-faint)]"> · 같은 소리</span>
  );
  return v ? <>{jp(v)} → {v.koreanMeanings[0]}{partner(v)}{sameSound}</> : null;
}

