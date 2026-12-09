import type { VocabCard } from "./types";

/*
 * 자동사·타동사 짝 (閉まる ↔ 閉める, 壊れる ↔ 壊す). 같은 한자, 같은 한자 읽기에 오쿠리가나만
 * 조금 다른 두 동사를 짝으로 본다. 오쿠리가나에 한자가 섞인 복합동사(受け取る·引っ越す)나
 * 꼬리가 길게 다른 것(見る ↔ 見つかる, 出る ↔ 出かける)은 짝이 아니다.
 */

const LEAD = /^[一-鿿々]+/;

function split(v: VocabCard): { stem: string; kana: string; okuri: string } | null {
  const lead = v.word.match(LEAD)?.[0];
  if (!lead) return null;
  const okuri = v.word.slice(lead.length);
  if (!okuri || /[一-鿿]/.test(okuri) || !v.reading.endsWith(okuri)) return null;
  return { stem: lead, kana: v.reading.slice(0, v.reading.length - okuri.length), okuri };
}

function isPair(a: string, b: string): boolean {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const ta = a.slice(i), tb = b.slice(i);
  return ta !== tb && ta.length >= 1 && tb.length >= 1 && ta.length <= 2 && tb.length <= 2;
}

const cache = new WeakMap<readonly VocabCard[], Map<string, VocabCard[]>>();

function indexOf(vocab: readonly VocabCard[]): Map<string, VocabCard[]> {
  let idx = cache.get(vocab);
  if (idx) return idx;
  idx = new Map();
  for (const v of vocab) {
    if (v.verbGroup === "not_verb" || v.verbGroup === "irregular" || /する$/.test(v.word)) continue;
    const s = split(v);
    if (!s) continue;
    const key = `${s.stem}|${s.kana}`;
    idx.set(key, [...(idx.get(key) ?? []), v]);
  }
  cache.set(vocab, idx);
  return idx;
}

/** 이 동사의 자·타동사 짝 (보통 하나). 동사가 아니거나 짝이 없으면 []. */
export function verbPairsOf(card: VocabCard, vocab: readonly VocabCard[]): VocabCard[] {
  const s = split(card);
  if (!s || card.verbGroup === "not_verb") return [];
  return (indexOf(vocab).get(`${s.stem}|${s.kana}`) ?? []).filter(
    (w) => w.id !== card.id && isPair(s.okuri, split(w)!.okuri),
  );
}
