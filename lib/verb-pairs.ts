import { inflectedRuby } from "./inflected-ruby";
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

/**
 * 문장 빈칸(활용된 꼴일 수도 있음)이 짝 동사의 한쪽이면, 다른 쪽을 같은 꼴로 만든 것.
 * 止まった → 止めた, 開けて → 開いて, 変わる → 変える. 문장 퀴즈 오답에 넣어 자·타동사를 문맥으로 가르게 한다.
 */
export function pairedSurface(
  blank: string,
  vocab: readonly VocabCard[],
  byWord: ReadonlyMap<string, VocabCard>,
  dictionaryFormOf: (s: string, v: readonly VocabCard[]) => { card: VocabCard; label: string } | null,
  inflectionsOf: (c: VocabCard) => { surface: string; label: string }[],
): { surface: string; ruby: string } | null {
  const plain = byWord.get(blank);
  const conj = plain ? null : dictionaryFormOf(blank, vocab);
  const base = plain ?? conj?.card;
  if (!base) return null;
  const pair = verbPairsOf(base, vocab)[0];
  if (!pair) return null;
  let surface = pair.word;
  if (conj) {
    const kanji = /[一-鿿]/.test(blank);
    const same = inflectionsOf(pair).filter((i) => i.label === conj.label);
    const hit = same.find((i) => /[一-鿿]/.test(i.surface) === kanji) ?? same[0];
    if (!hit) return null;
    surface = hit.surface;
  }
  return { surface, ruby: inflectedRuby(pair, surface) ?? surface };
}

