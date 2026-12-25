import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it, test } from "vitest";
import { HANJA_WORDS, koreanHanjaWord } from "@/lib/hanja-words";

/** 받침 번호 (0 = 없음). */
function finalOf(syllable: string): number {
  return (syllable.charCodeAt(0) - 0xac00) % 28;
}

/** 두음법칙이 걸리는 가운뎃소리: ㅑ ㅕ ㅖ ㅛ ㅠ ㅣ — 앞의 ㄴ·ㄹ이 ㅇ이 된다 (녀 → 여, 리 → 이). */
const Y_VOWELS = new Set([2, 6, 7, 12, 17, 20]);
const RIEUL = 5;
const NIEUN = 2;
const IEUNG = 11;

/** 한 글자의 첫소리를 바꾼다 (한글 음절이 아니면 그대로). */
function withInitial(syl: string, initial: number): string {
  const c = syl.charCodeAt(0) - 0xac00;
  return c < 0 || c > 11171 ? syl : String.fromCharCode(0xac00 + initial * 588 + (c % 588));
}

/**
 * 한자의 원래 음(koreanSound)을 이어 붙인 말을 한국어 표기로: 리용 → 이용, 련습 → 연습, 로인 → 노인.
 * 단어 안의 렬·률은 앞 글자에 받침이 없거나 ㄴ이면 열·율 (비률 → 비율).
 */
function applyDueum(sounds: readonly string[]): string {
  return sounds
    .map((s, i) => {
      const c = s.charCodeAt(0) - 0xac00;
      if (c < 0 || c > 11171) return s;
      const initial = Math.floor(c / 588);
      const vowel = Math.floor((c % 588) / 28);
      if (i > 0) {
        const fin = finalOf(sounds[i - 1]);
        return (s === "렬" || s === "률") && (fin === 0 || fin === 4) ? withInitial(s, IEUNG) : s;
      }
      if ((initial === RIEUL || initial === NIEUN) && Y_VOWELS.has(vowel)) return withInitial(s, IEUNG);
      return initial === RIEUL ? withInitial(s, NIEUN) : s;
    })
    .join("");
}

const SOUND = new Map<string, string[]>(
  readdirSync("data/seeds")
    .filter((f) => f.startsWith("kanji"))
    .flatMap((f) => JSON.parse(readFileSync(`data/seeds/${f}`, "utf8")) as { kanji: string; koreanSound: string[] }[])
    .map((k) => [k.kanji, k.koreanSound]),
);

/** 자리에 따라 달라지는 음 — 한자 카드에는 대표 음만 있다. */
const EXTRA: Record<string, string[]> = { 更: ["갱"], 不: ["부"], 難: ["란"] };

describe("한국어에서도 쓰는 한자어 (韓 줄)", () => {
  it("있는 말만 보인다", () => {
    expect(koreanHanjaWord("今日")).toBe("금일");
    expect(koreanHanjaWord("更新")).toBe("갱신");
    for (const w of ["靴下", "霧雨", "病気", "食べる"]) expect(koreanHanjaWord(w)).toBeNull();
  });

  it("적은 한글이 한자의 음과 맞는다 (오타 방지)", () => {
    const bad = [...HANJA_WORDS].filter(([word, ko]) => {
      let all: string[][] = [[]];
      for (const ch of word) all = all.flatMap((p) => [...(SOUND.get(ch) ?? ["?"]), ...(EXTRA[ch] ?? [])].map((s) => [...p, s]));
      return !all.some((sounds) => applyDueum(sounds) === ko);
    });
    expect(bad).toEqual([]);
  });
});

describe("applyDueum", () => {
  test.each([
    [["리", "용"], "이용"], // 利用
    [["련", "습"], "연습"], // 練習
    [["녀", "성"], "여성"], // 女性
    [["로", "인"], "노인"], // 老人
    [["래", "월"], "내월"], // 来月
    [["미", "래"], "미래"], // 未来 — 첫 글자만
    [["비", "률"], "비율"], // 比率
    [["확", "률"], "확률"], // 確率
    [["내", "용"], "내용"], // ㄴ은 ㅣ·이중모음 앞에서만
  ] as const)("%j → %s", (sounds, out) => {
    expect(applyDueum(sounds)).toBe(out);
  });
});
