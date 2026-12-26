import { inflectionsOf } from "./inflect";
import { headOf, readsAs, unpackRuby } from "./ruby-reading";
import type { VocabCard } from "./types";

/*
 * 글 속 단어 찾기: 단어 카드 중 본문에 나온 것 (활용된 꼴 — 帰ります·食べて — 도 원형으로).
 * 짧은 글 읽기를 마친 뒤 "이 글의 단어"로 보여 줘 읽은 글과 단어장을 잇는다.
 * 한자가 있는 단어만, 다른 단어 안에 들어간 짧은 단어(日本語 속 日本)는 뺀다.
 */

const KANJI = /[一-鿿々]/;
// 一·二 같은 수사 하나짜리는 어디에나 걸려서 뺀다 (一日·三日 같은 날짜 단어는 남는다)
const BARE_NUMBER = /^[一二三四五六七八九十百千万]+$/;

// 단어마다 활용 꼴 계산은 비싸서 카드 객체별로 한 번만 한다 (글 여러 편을 훑을 때)
const surfaceCache = new WeakMap<VocabCard, string[]>();
function surfacesOf(c: VocabCard): string[] {
  let s = surfaceCache.get(c);
  if (!s) {
    s = [c.word, ...inflectionsOf(c).map((i) => i.surface).filter((x) => KANJI.test(x))];
    // 어간만으로도 나온다 (片付けも·食べ始める) — 없으면 片付く의 명령형 片付け로 잡힌다
    if (c.verbGroup === "ichidan" && c.word.length > 2) s.push(c.word.slice(0, -1));
    surfaceCache.set(c, s);
  }
  return s;
}

/** 적힌 꼴이 사전형에 가까울수록 크다: 그대로면 무한대, 아니면 원형이 긴 쪽. */
const plainness = (h: { card: VocabCard; exact: boolean }) => (h.exact ? Infinity : h.card.word.length);

/** text는 후리가나 마크업이 있어도 된다 — 있으면 한 루비 묶음 안쪽만 걸린 짧은 단어는 뺀다. */
export function wordsInText(markup: string, vocab: readonly VocabCard[], limit = 12): VocabCard[] {
  const { text, units } = unpackRuby(markup);
  const hits: { card: VocabCard; at: number; len: number; exact: boolean }[] = [];
  const seen = new Set<string>();
  for (const c of vocab) {
    if (!KANJI.test(c.word) || BARE_NUMBER.test(c.word) || seen.has(c.word)) continue;
    const surfaces = surfacesOf(c);
    let head: ReturnType<typeof headOf> | undefined; // 글에 나온 단어만 계산한다
    // 글의 루비와 읽기가 다르면 다른 단어다 — 行った(いった)는 行う(おこなう)가 아니다
    let best: { at: number; len: number } | null = null;
    for (const s of surfaces) {
      let at = text.indexOf(s);
      while (at >= 0 && !readsAs((head ??= headOf(c)), text, units, at)) at = text.indexOf(s, at + 1);
      if (at >= 0 && (!best || at < best.at || (at === best.at && s.length > best.len))) best = { at, len: s.length };
    }
    if (best) {
      seen.add(c.word);
      hits.push({ card: c, ...best, exact: text.slice(best.at, best.at + best.len) === c.word });
    }
  }
  // 끝이 한 루비 묶음 한가운데면 다른 말에 걸친 것이다 (この方法 속 この方) — 다른 단어를 가리기 전에 뺀다
  const real = hits.filter((h) => !units.some(({ at, len }) => at < h.at + h.len && h.at + h.len < at + len));
  return real
    .filter((h) => !units.some(({ at, len }) => len > h.len && at <= h.at && h.at + h.len <= at + len))
    .filter((h) => !real.some((o) => o !== h && o.len > h.len && o.at <= h.at && h.at + h.len <= o.at + o.len))
    // 앞 단어 한가운데서 시작하면 우연히 이어진 글자다 (元気になる 속 気になる)
    .filter((h) => !real.some((o) => o.at < h.at && h.at < o.at + o.len))
    // 같은 자리를 똑같이 덮으면 활용이 덜 된 쪽 (生まれた → 生む의 수동이 아니라 生まれる, 近く → 近い가 아니라 近く)
    .filter((h) => !real.some((o) => o.at === h.at && o.len === h.len && plainness(o) > plainness(h)))
    .sort((a, b) => a.at - b.at)
    .slice(0, limit)
    .map((h) => h.card);
}

/**
 * 거꾸로: 단어 → 그 단어가 나오는 글 id들 (글 순서). 단어 카드의 "글에서 보기"에 쓴다.
 * 단어장 배열이 같으면 한 번만 만든다.
 */
const indexCache = new WeakMap<readonly VocabCard[], Map<string, string[]>>();
export function passagesByWord(
  passages: readonly { id: string; lines: readonly (readonly string[])[] }[],
  vocab: readonly VocabCard[],
): Map<string, string[]> {
  const cached = indexCache.get(vocab);
  if (cached) return cached;
  const index = new Map<string, string[]>();
  for (const p of passages)
    for (const c of wordsInText(p.lines.map(([jp]) => jp).join(""), vocab, Infinity)) {
      const ids = index.get(c.word) ?? [];
      ids.push(p.id);
      index.set(c.word, ids);
    }
  indexCache.set(vocab, index);
  return index;
}
