import { dictionaryFormOf } from "./inflect";
import type { VocabCard } from "./types";

export interface BaseWord {
  card: VocabCard;
  /** 활용형이면 그 꼴 이름 (과거형 …). 그대로거나 어간·명사 꼬리면 null. */
  label: string | null;
  /** 명사 뒤에 붙은 가나 (辞書のため → のため) */
  tail?: string;
}

const NOT_A_READING = new Set(["した", "して", "いっぱい"]);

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
  // 어간만 남은 꼴 (切り＋ます, 泳が＋ない, 洗っ＋た), 歌いませんか·歌いましょう → 歌います, 運べない → 運べる
  for (const s of [word + "ます", word + "ない", word + "た", word.replace(/ませんか$/, "ます"), word.replace(/ましょう$/, "ます"), word.replace(/ない$/, "る")]) {
    if (s === word) continue;
    const hit = dictionaryFormOf(s, vocab);
    if (hit) return { card: hit.card, label: null };
  }
  // 명사 + 조사·だ·する (辞書のため, 複雑だ, 入学しました). 아무 가나나 받으면 空いて가 空(そら)+いて로 읽힌다
  const m = word.match(/^(.+?)(の(?:ため)?|だ(?:った)?|です|でした|な|に|で|が|を|は|も|と|する|し(?:ます|ました|ません|て|た|ない))$/);
  const head = m && byWord.get(m[1]);
  if (m && head && head.verbGroup === "not_verb") return { card: head, label: null, tail: m[2] };
  // 정중체 꼬리 (高かったです → 高かった 과거형)
  const polite = word.match(/^(.+[いた])です$/);
  if (polite) {
    const inner = baseWordOf(polite[1], vocab, byWord);
    if (inner) return inner;
  }
  // 가나로 쓴 말 (ながい → 長い). 읽기가 같은 카드가 여럿이면 어느 말인지 모르고(かく → 書く·描く),
  // した(する의 과거)·いっぱい(가득)는 읽기만 같은 딴 말이라 묻지 않는다
  if (word.length < 2 || NOT_A_READING.has(word)) return null;
  const byReading = vocab.filter((v) => v.reading === word && v.word !== word);
  return byReading.length === 1 ? { card: byReading[0], label: null } : null;
}
