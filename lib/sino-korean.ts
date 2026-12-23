/**
 * 한국 한자음 받침 ↔ 일본 음독 어미의 규칙적 대응.
 *
 * 한국어 화자에게만 있는 지름길: 학(ㄱ) → がく, 일(ㄹ) → いち, 생(ㅇ) → せい,
 * 급(ㅂ) → きゅう, 산(ㄴ)·삼(ㅁ) → さん. 규칙이 실제로 들어맞는 한자에만 힌트를
 * 준다 — 안 맞는 걸 보여주면 오히려 헷갈린다. 정답 면에서만 쓴다 (앞면에 한국어
 * 힌트 금지, CLAUDE.md).
 */

const RULES: Record<number, { batchim: string; endings: readonly string[] }> = {
  1: { batchim: "ㄱ", endings: ["く", "き"] },
  4: { batchim: "ㄴ", endings: ["ん"] },
  8: { batchim: "ㄹ", endings: ["つ", "ち"] },
  16: { batchim: "ㅁ", endings: ["ん"] },
  17: { batchim: "ㅂ", endings: ["う"] },
  21: { batchim: "ㅇ", endings: ["う", "い"] },
};

/** 받침 index (종성, 0 = 없음) of a precomposed Hangul syllable, or null. */
function finalOf(syllable: string): number | null {
  const code = syllable.codePointAt(0);
  if (code === undefined || code < 0xac00 || code > 0xd7a3) return null;
  return (code - 0xac00) % 28;
}

export interface SinoKoreanHint {
  sound: string;
  reading: string;
  batchim: string;
  endings: readonly string[];
}

/**
 * First (Korean sound, on-reading) pair that follows the rule, or null.
 * One-mora readings are skipped: a lone く/き is not the 받침 echo.
 */
export function sinoKoreanHint(
  koreanSounds: readonly string[],
  onReadings: readonly string[],
): SinoKoreanHint | null {
  for (const sound of koreanSounds) {
    const fin = finalOf([...sound].at(-1) ?? "");
    const rule = fin === null ? undefined : RULES[fin];
    if (!rule) continue;
    for (const reading of onReadings) {
      if ([...reading].length < 2) continue;
      if (rule.endings.some((e) => reading.endsWith(e))) {
        return { sound, reading, batchim: rule.batchim, endings: rule.endings };
      }
    }
  }
  return null;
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
export function applyDueum(sounds: readonly string[]): string {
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

/**
 * 한자로만 된 단어의 한국 한자음 (学生 → 학생, 時間 → 시간). 한 글자라도 한자 카드가
 * 없거나 가나가 섞이면 null — 일부만 보여 주면 오히려 헷갈린다. 각 한자의 대표 음
 * (koreanSound[0])을 잇고 두음법칙을 적용한다. 숙자훈(今日 등)은 한국 음과 일본 읽기가 대응하지 않지만,
 * 한국어 단어로서의 한자어(금일)를 보여 주는 것이라 그대로 둔다.
 */
export function koreanReadingOfWord(
  word: string,
  kanjiById: ReadonlyMap<string, { koreanSound: readonly string[] }>,
): string | null {
  const chars = [...word];
  if (chars.length < 2) return null;
  const out: string[] = [];
  for (const ch of chars) {
    const k = kanjiById.get(ch);
    const s = k?.koreanSound[0];
    if (!s) return null;
    out.push(s);
  }
  return applyDueum(out);
}
