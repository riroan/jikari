import { COUNTERS, readNumber, readTime, readYen } from "./listening-numbers";

/*
 * 한자 숫자 + 조수사 표기(三冊, 二十本, 九百円, 七時半, 何匹)를 가나 읽기로.
 * 문장 퀴즈 선지에 후리가나를 달아, 정답만 후리가나가 있어 티 나는 일을 막는다.
 */

/** 1~10 읽기 (listening-numbers와 같은 표). 11 이상은 十의 자리 + 1~9, 딱 떨어지는 十 단위는 수 + 10번째. */
const TABLE: Record<string, string[]> = Object.fromEntries(Object.entries(COUNTERS).map(([k, v]) => [k, v.readings]));
const NAN: Record<string, string> = {
  本: "なんぼん", 匹: "なんびき", 杯: "なんばい", 人: "なんにん", 階: "なんがい", 冊: "なんさつ", 台: "なんだい",
  歳: "なんさい", 回: "なんかい", 枚: "なんまい", 個: "なんこ", 円: "なんえん", 時: "なんじ", つ: "いくつ",
};
const DIGIT: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const UNIT: Record<string, number> = { 十: 10, 百: 100, 千: 1000, 万: 10000 };

/** 一万二千三百 → 12300. 한자 숫자가 아니면 null. */
export function kanjiNumber(s: string): number | null {
  if (!s) return null;
  let total = 0;
  let section = 0;
  let digit = 0;
  for (const ch of s) {
    if (DIGIT[ch]) digit = DIGIT[ch];
    else if (ch === "万") {
      total += (section + digit || 1) * 10000;
      section = digit = 0;
    } else if (UNIT[ch]) {
      section += (digit || 1) * UNIT[ch];
      digit = 0;
    } else return null;
  }
  return total + section + digit;
}

function counted(n: number, counter: string): string | null {
  if (counter === "円") return readYen(n);
  if (counter === "時") return n <= 12 ? readTime(n, 0) : null;
  if (counter === "人" && n > 2) return readNumber(n).replace(/よん$/, "よ") + "にん";
  if (counter === "歳" && n === 20) return "はたち";
  const t = TABLE[counter];
  if (!t || n < 1 || n >= 100) return null;
  if (n <= 10) return t[n - 1] ?? null;
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  if (ones === 0) return readNumber(tens) + t[9];
  return readNumber(tens * 10) + t[ones - 1];
}

/** 三冊 → さんさつ, 二十本 → にじゅっぽん, 九百円 → きゅうひゃくえん, 七時半 → しちじはん. 모르면 null. */
export function counterReading(word: string): string | null {
  let m = word.match(/^(.+)時半$/);
  if (m) {
    const h = kanjiNumber(m[1]);
    return h && h <= 12 ? readTime(h, 0) + "はん" : null;
  }
  m = word.match(/^(何|[一二三四五六七八九十百千万]+)(.+)$/);
  if (!m) return null;
  if (m[1] === "何") return NAN[m[2]] ?? null;
  const n = kanjiNumber(m[1]);
  return n ? counted(n, m[2]) : null;
}

/**
 * 단어 카드가 「수 + 조수사」(三冊, 一本, 何人)면 그 조수사의 1~10 중 소리가 바뀌는 것만:
 * 本 → 1 いっぽん · 3 さんぼん · 6 ろっぽん · 8 はっぽん · 10 じゅっぽん. 규칙대로면 빼고, 없으면 null.
 */
export function counterIrregulars(word: string): { counter: string; items: { n: number; reading: string }[] } | null {
  const m = word.match(/^(?:[一二三四五六七八九十]+|何)(.+)$/);
  const readings = m && TABLE[m[1]];
  if (!m || !readings) return null;
  const five = readings[4];
  const base = five?.startsWith("ご") ? five.slice(1) : null;
  const items = readings
    .map((reading, i) => ({ n: i + 1, reading }))
    .filter(({ n, reading }) => !base || reading !== readNumber(n) + base);
  if (m[1] === "歳") items.push({ n: 20, reading: "はたち" });
  return items.length ? { counter: m[1], items } : null;
}
