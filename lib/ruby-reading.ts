import { toHiragana } from "wanakana";
import type { VocabCard } from "./types";

/*
 * 글자 모양이 같은 다른 단어를 후리가나로 가려낸다 — 行った(いった)는 行う(おこなう)가 아니고,
 * 十分(じゅっぷん)은 十分(じゅうぶん)이 아니다.
 */

const KANJI = /[一-鿿々]/;

export type Unit = { at: number; len: number; reading: string };

/** {今日中|きょうじゅう} 마크업을 벗기고, 루비 묶음의 위치와 읽기를 남긴다 (그 안의 中은 なか가 아니다). */
export function unpackRuby(markup: string): { text: string; units: Unit[] } {
  const units: Unit[] = [];
  let text = "";
  for (const m of markup.matchAll(/\{([^|}]*)\|([^}]*)\}|[^{]+|\{/g)) {
    if (m[1] !== undefined) {
      units.push({ at: text.length, len: m[1].length, reading: m[2] });
      text += m[1];
    } else text += m[0];
  }
  return { text, units };
}

type Head = { len: number; reading: string };

/** 단어의 마지막 한자까지와 그 읽기 — 行う는 行·おこな, 行く는 行·い. 활용해도 변하지 않는 부분이다. */
export function headOf(c: Pick<VocabCard, "word" | "reading">): Head | null {
  const len = c.word.length - (c.word.match(/[^一-鿿々]*$/)?.[0].length ?? 0);
  const tail = c.word.slice(len);
  // 来る는 활용하면 읽기가 바뀐다 (くる·きます·こない)
  if (c.word.endsWith("来る") || !c.reading.endsWith(tail)) return null;
  return { len, reading: toHiragana(c.reading.slice(0, c.reading.length - tail.length)) };
}

/** text[at, at+len)의 읽기. 루비가 없는 한자가 있거나 묶음이 중간에 걸치면 알 수 없으므로 null. */
function readingAt(text: string, units: Unit[], at: number, len: number): string | null {
  let out = "";
  for (let i = at; i < at + len; ) {
    const u = units.find((x) => x.at <= i && i < x.at + x.len);
    if (u) {
      if (u.at !== i || u.at + u.len > at + len) return null;
      out += u.reading;
      i += u.len;
    } else {
      if (KANJI.test(text[i])) return null;
      out += text[i++];
    }
  }
  return toHiragana(out);
}

/** text의 at 자리가 그 단어의 읽기인가. 루비로 알 수 없으면 맞다고 본다. */
export function readsAs(head: Head | null, text: string, units: Unit[], at: number): boolean {
  if (!head) return true;
  const r = readingAt(text, units, at, head.len);
  if (!r || r === head.reading) return true;
  // 品切(しなぎれ)를 {品切|しなぎ}れ로 쓴 경우 — 이어지는 가나까지 합쳐서 맞으면 같은 말
  const after = at + head.len;
  return head.reading === r + toHiragana(text.slice(after, after + head.reading.length - r.length));
}
