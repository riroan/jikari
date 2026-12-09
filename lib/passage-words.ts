import { inflectionsOf } from "./inflect";
import type { VocabCard } from "./types";

/*
 * 글 속 단어 찾기: 단어 카드 중 본문에 나온 것 (활용된 꼴 — 帰ります·食べて — 도 원형으로).
 * 짧은 글 읽기를 마친 뒤 "이 글의 단어"로 보여 줘 읽은 글과 단어장을 잇는다.
 * 한자가 있는 단어만, 다른 단어 안에 들어간 짧은 단어(日本語 속 日本)는 뺀다.
 */

const KANJI = /[一-鿿々]/;
// 一·二 같은 수사 하나짜리는 어디에나 걸려서 뺀다 (一日·三日 같은 날짜 단어는 남는다)
const BARE_NUMBER = /^[一二三四五六七八九十百千万]+$/;

/** {今日中|きょうじゅう} 마크업을 벗기고, 여러 글자 루비 묶음의 위치를 남긴다 (그 안의 中은 なか가 아니다). */
function unpackRuby(markup: string): { text: string; units: [number, number][] } {
  const units: [number, number][] = [];
  let text = "";
  for (const m of markup.matchAll(/\{([^|}]*)\|[^}]*\}|[^{]+|\{/g)) {
    if (m[1] !== undefined) {
      if (m[1].length > 1) units.push([text.length, m[1].length]);
      text += m[1];
    } else text += m[0];
  }
  return { text, units };
}

/** text는 후리가나 마크업이 있어도 된다 — 있으면 한 루비 묶음 안쪽만 걸린 짧은 단어는 뺀다. */
export function wordsInText(markup: string, vocab: readonly VocabCard[], limit = 12): VocabCard[] {
  const { text, units } = unpackRuby(markup);
  const hits: { card: VocabCard; at: number; len: number }[] = [];
  const seen = new Set<string>();
  for (const c of vocab) {
    if (!KANJI.test(c.word) || BARE_NUMBER.test(c.word) || seen.has(c.word)) continue;
    const surfaces = [c.word, ...inflectionsOf(c).map((i) => i.surface).filter((s) => KANJI.test(s))];
    let best: { at: number; len: number } | null = null;
    for (const s of surfaces) {
      const at = text.indexOf(s);
      if (at >= 0 && (!best || at < best.at || (at === best.at && s.length > best.len))) best = { at, len: s.length };
    }
    if (best) {
      seen.add(c.word);
      hits.push({ card: c, ...best });
    }
  }
  return hits
    .filter((h) => !units.some(([at, len]) => len > h.len && at <= h.at && h.at + h.len <= at + len))
    .filter((h) => !hits.some((o) => o !== h && o.len > h.len && o.at <= h.at && h.at + h.len <= o.at + o.len))
    .sort((a, b) => a.at - b.at)
    .slice(0, limit)
    .map((h) => h.card);
}
