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

/** 꼴은 짝처럼 생겼지만 뜻이 다르거나(分ける 나누다 / 分かる 알다) 둘 다 자동사·타동사인 것 */
const NOT_PAIR = new Set(
  "分かる/分ける 暮らす/暮れる 見える/見せる 向かう/向く 鳴く/鳴る 転がる/転ぶ 浮かぶ/浮く 間違う/間違える".split(" "),
);
const notPair = (a: string, b: string) => NOT_PAIR.has([a, b].sort().join("/"));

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
    (w) => w.id !== card.id && !notPair(w.word, card.word) && isPair(s.okuri, split(w)!.okuri),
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


/*
 * 짝의 타동사 쪽. 꼴로는 못 가린다 — 開ける는 타동사인데 焼ける는 자동사다.
 * 둘 다 타동사인 짝(預かる/預ける, 見る/見せる)과 を를 쓰는 이동 자동사(道を渡る)는 넣지 않는다.
 */
const TRANSITIVE = new Set(
  (
    "決める 変える 通す 動かす 止める 戻す 直す 汚す 増やす 減らす 乗せる 温める 曲げる 折る 切る " +
    "伝える 助ける 乾かす 下げる 回す 割る 倒す 冷ます 混ぜる 流す 隠す 外す 当てる 育てる 沸かす 焼く " +
    "壊す 見つける 冷やす 届ける 残す 続ける 並べる 起こす 開ける 閉める 始める 集める 落とす " +
    "足す 散らかす 伸ばす 捕まえる 燃やす 破る 終える 積む 詰める 治す 過ごす 進める 縮める 立てる 建てる"
  ).split(" "),
);

/** 짝 안에서 이 동사가 타동사(〜を)인지 자동사(〜が)인지. 정해 둔 짝이 아니면 null. */
export function transitivity(card: VocabCard, partner: VocabCard): "vt" | "vi" | null {
  const a = TRANSITIVE.has(card.word);
  const b = TRANSITIVE.has(partner.word);
  if (a === b) return null;
  return a ? "vt" : "vi";
}

/** 〜を / 〜が — 짝 동사 옆에 붙이는 조사 틀 */
export function particleFrame(card: VocabCard, partner: VocabCard): "〜を" | "〜が" | null {
  const t = transitivity(card, partner);
  return t === "vt" ? "〜を" : t === "vi" ? "〜が" : null;
}
