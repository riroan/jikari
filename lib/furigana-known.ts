import { toHiragana } from "wanakana";
import type { KanjiCard } from "./types";

/**
 * 「아는 한자는 후리가나 숨기기」 판단. 한자를 안다고 단어 읽기까지 아는 건 아니라
 * (今日 → きょう), 후리가나가 그 한자들의 음독·훈독 조합(연탁·촉음 포함)으로
 * 그대로 설명될 때만 숨긴다. 설명이 안 되는 읽기는 아는 한자라도 남긴다.
 */

const RENDAKU: Record<string, string[]> = {
  か: ["が"], き: ["ぎ"], く: ["ぐ"], け: ["げ"], こ: ["ご"],
  さ: ["ざ"], し: ["じ"], す: ["ず"], せ: ["ぜ"], そ: ["ぞ"],
  た: ["だ"], ち: ["ぢ", "じ"], つ: ["づ", "ず"], て: ["で"], と: ["ど"],
  は: ["ば", "ぱ"], ひ: ["び", "ぴ"], ふ: ["ぶ", "ぷ"], へ: ["べ", "ぺ"], ほ: ["ぼ", "ぽ"],
};

export interface KanjiReadings {
  /** 음독 (히라가나) */
  on: readonly string[];
  /** 훈독 전체 (히라가나, 오쿠리가나 포함: いく·たべる) */
  kun: readonly string[];
}

/** 한 한자의 읽기들(히라가나). 카드의 훈독엔 오쿠리가나 구분(.)이 없을 수 있다. */
export function kanjiReadings(k: Pick<KanjiCard, "onReadings" | "kunReadings">): KanjiReadings {
  const clean = (r: string) => toHiragana(r.replace(/[.-]/g, ""));
  return {
    on: [...new Set(k.onReadings.map(clean).filter(Boolean))],
    kun: [...new Set(k.kunReadings.map(clean).filter(Boolean))],
  };
}

/** 연탁(첫 글자 탁음화)·촉음(끝 つちくき → っ) 변형까지. */
function variants(r: string, first: boolean, last: boolean): string[] {
  const out = [r];
  if (!first) for (const d of RENDAKU[r[0]] ?? []) out.push(d + r.slice(1));
  if (!last && /[つちくき]$/.test(r)) for (const x of [...out]) out.push(x.slice(0, -1) + "っ");
  return out;
}

export interface KnownKanji {
  known: ReadonlySet<string>;
  readings: ReadonlyMap<string, KanjiReadings>;
}

/** base(한자들)의 후리가나가 아는 한자들의 읽기로 설명되면 true → 후리가나를 숨긴다. */
export function readingIsKnown(base: string, furigana: string, k: KnownKanji): boolean {
  const chars = [...base];
  if (chars.length === 0) return false;
  const reading = toHiragana(furigana);
  const go = (i: number, pos: number, prev: string | null): boolean => {
    if (i === chars.length) return pos === reading.length;
    let ch = chars[i];
    if (ch === "々" && prev) ch = prev;
    if (!k.known.has(ch)) return false;
    const rs = k.readings.get(ch);
    if (!rs) return false;
    const first = i === 0;
    const last = i === chars.length - 1;
    for (const r of [...rs.on, ...rs.kun])
      for (const v of variants(r, first, last))
        if (reading.startsWith(v, pos) && go(i + 1, pos + v.length, ch)) return true;
    // 마지막 한자는 훈독의 어간만 덮을 수 있다: {行|い}く, {食|た}べる (오쿠리가나는 루비 밖)
    if (last) {
      const rest = reading.slice(pos);
      if (rest && rs.kun.some((r) => variants(r, first, true).some((v) => v.length > rest.length && v.startsWith(rest))))
        return true;
    }
    return false;
  };
  return go(0, 0, null);
}
