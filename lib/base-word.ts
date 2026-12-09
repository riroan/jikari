import { dictionaryFormOf } from "./inflect";
import type { VocabCard } from "./types";

export interface BaseWord {
  card: VocabCard;
  /** 활용형이면 그 꼴 이름 (과거형 …). 그대로거나 어간·명사 꼬리면 null. */
  label: string | null;
  /** 명사 뒤에 붙은 가나 (辞書のため → のため) */
  tail?: string;
}

/**
 * 선지·빈칸에 쓰인 말을 단어 카드로 되돌린다:
 * 切符 → 切符, 止めた → 止める(과거형), 切り·泳が → 切る·泳ぐ (어간), 辞書のため → 辞書, ながい → 長い.
 */
export function baseWordOf(
  word: string,
  vocab: readonly VocabCard[],
  byWord: ReadonlyMap<string, VocabCard>,
): BaseWord | null {
  const direct = byWord.get(word);
  if (direct) return { card: direct, label: null };
  const conj = dictionaryFormOf(word, vocab);
  if (conj) return { card: conj.card, label: conj.label };
  // 어간만 남은 꼴 (切り＋ます, 泳が＋ない, 洗っ＋た), 歌いませんか → 歌います, 運べない → 運べる
  for (const s of [word + "ます", word + "ない", word + "た", word.replace(/ませんか$/, "ます"), word.replace(/ない$/, "る")]) {
    if (s === word) continue;
    const hit = dictionaryFormOf(s, vocab);
    if (hit) return { card: hit.card, label: null };
  }
  // 명사 + 가나 꼬리 (辞書のため, 複雑だ)
  for (let i = word.length - 1; i > 0; i--) {
    if (!/^[぀-ゟ]+$/.test(word.slice(i))) break;
    const head = byWord.get(word.slice(0, i));
    if (head) return { card: head, label: null, tail: word.slice(i) };
  }
  // 가나로 쓴 말 (ながい → 長い)
  const byReading = vocab.find((v) => v.reading === word && v.word !== word);
  return byReading ? { card: byReading, label: null } : null;
}
