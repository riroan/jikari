import type { VocabCard } from "./types";

/*
 * 같은 소리 다른 단어 (あつい: 暑い · 熱い · 厚い, きる: 着る · 切る). 듣기에서는 구별이 안 되고
 * 쓸 때는 한자를 골라야 해서, 한 단어를 볼 때 나머지를 나란히 보여 준다.
 * 한자가 들어간 표기끼리만 (가나 단어와 같은 소리인 것은 짝이 아니다).
 */

const KANJI = /[一-鿿々]/;
const cache = new WeakMap<readonly VocabCard[], Map<string, VocabCard[]>>();

function indexOf(vocab: readonly VocabCard[]): Map<string, VocabCard[]> {
  let idx = cache.get(vocab);
  if (idx) return idx;
  idx = new Map();
  for (const v of vocab) {
    if (!KANJI.test(v.word) || v.word === v.reading) continue;
    const list = idx.get(v.reading) ?? [];
    // 같은 표기가 시드 두 곳에 있어도 한 번만
    if (!list.some((w) => w.word === v.word)) list.push(v);
    idx.set(v.reading, list);
  }
  cache.set(vocab, idx);
  return idx;
}

/** 오쿠리가나·표기만 다른 같은 말 (品切·品切れ, 思いつく·思い付く) — 한쪽 한자가 다른 쪽의 앞부분이다.
 *  둘 다 한자뿐이면 다른 말이다 (風·風邪). */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  if (!/[ぁ-ゖ]/.test(a + b)) return false;
  const ka = a.replace(/[^一-鿿々]/g, ""), kb = b.replace(/[^一-鿿々]/g, "");
  return ka.startsWith(kb) || kb.startsWith(ka);
}

/** 이 단어와 읽기가 같고 표기가 다른 단어들 (최대 3개). 없으면 []. */
export function homophonesOf(card: VocabCard, vocab: readonly VocabCard[]): VocabCard[] {
  if (!KANJI.test(card.word)) return [];
  return (indexOf(vocab).get(card.reading) ?? []).filter((w) => !sameWord(w.word, card.word)).slice(0, 3);
}
