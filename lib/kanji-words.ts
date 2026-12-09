import type { VocabCard } from "./types";

/** Vocab containing each kanji, easiest JLPT level first (5 = N5), then shorter words. */
let cache: { vocab: VocabCard[]; idx: Map<string, VocabCard[]> } | null = null;

function build(vocab: VocabCard[]): Map<string, VocabCard[]> {
  const idx = new Map<string, VocabCard[]>();
  const sorted = [...vocab].sort(
    (a, b) => b.jlptLevel - a.jlptLevel || a.word.length - b.word.length,
  );
  for (const v of sorted) {
    for (const ch of new Set(v.word)) {
      if (v.word === ch) continue; // the kanji's own single-char card
      const list = idx.get(ch);
      if (list) list.push(v);
      else idx.set(ch, [v]);
    }
  }
  return idx;
}

export function wordsWithKanji(kanji: string, vocab: VocabCard[], max = 3): VocabCard[] {
  if (cache?.vocab !== vocab) cache = { vocab, idx: build(vocab) };
  return (cache.idx.get(kanji) ?? []).slice(0, max);
}

/**
 * 같은 한자를 쓰는 다른 단어 (店員 → 店長·喫茶店·会員…). 글자마다 perKanji개씩, 합쳐 max개.
 * 쉬운 급수·짧은 단어부터 — 이미 아는 단어에 새 단어를 걸어 기억하게.
 */
export function relatedByKanji(card: VocabCard, vocab: VocabCard[], perKanji = 2, max = 4): VocabCard[] {
  const out: VocabCard[] = [];
  for (const ch of new Set(card.word)) {
    if (!/\p{Script=Han}/u.test(ch)) continue;
    let n = 0;
    for (const v of wordsWithKanji(ch, vocab, 12)) {
      if (n >= perKanji || out.length >= max) break;
      if (v.id === card.id || v.word === card.word || out.includes(v)) continue;
      out.push(v);
      n++;
    }
  }
  return out;
}
