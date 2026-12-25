/**
 * 일본어 줄바꿈 자리 — 어절(文節)의 머리로 보이는 곳만 고른다.
 *
 * 브라우저는 일본어를 아무 글자 사이에서나 끊어 「つもりで/す」가 된다. 한자·가타카나·숫자는
 * 대개 어절의 머리에 오므로, 히라가나 바로 뒤에 그런 글자가 오는 자리만 허용해도 거의
 * 「週末は/友達と/山へ/紅葉を/見に/行くつもりです」로 끊긴다. 사전도 라이브러리도 필요 없다.
 * 구두점 뒤는 브라우저가 알아서 끊으므로 여기 넣지 않는다.
 */

const HEAD = /[一-鿿々〆ァ-ヺ0-9０-９A-Za-z＿「『（]/;
const HIRAGANA = /[ぁ-ゖ]/;
/** お米·ご飯의 お/ご는 뒤 글자에 붙인다. 앞이 조사처럼 끝날 때만 — 「りんご」의 ご는 아니다. */
const HONORIFIC = /[おご]/;
const PARTICLE_END = /[はがをにへとでもやかのて]/;

const COUNTER = /[月所国年条]/;
const NUMBER = /[0-9０-９一二三四五六七八九十百何数]/;

const KANJI = /[一-鿿々]/;
/** 食べ物·使い切る·乗り換え처럼 한자 사이에 낀 연용형 어미 한 글자. 조사(に·へ·で·て)는 뺀다. */
const STEM = /[一-鿿][きしちみりぎじびえけせねめれげぜべ]$/;
/** い는 형용사(高い枕)가 훨씬 많으므로 う동사 어간만: 使い切る·思い出す·買い物 */
const STEM_I = /[使言思買追払会合吸洗習違扱添拾縫]い$/;
const NOT_STEM = /(少し|同じ)$/;

/** 줄을 바꿔도 되는 위치(그 글자 앞) 모음. `plain`은 루비를 뺀 글. */
export function phraseBreaks(plain: string): Set<number> {
  const out = new Set<number>();
  for (let i = 1; i < plain.length; i++) {
    if (!HEAD.test(plain[i]) || !HIRAGANA.test(plain[i - 1])) continue;
    if (plain[i - 1] === "か" && COUNTER.test(plain[i]) && NUMBER.test(plain[i - 2] ?? "")) continue; // 一か月
    const before2 = plain.slice(Math.max(0, i - 2), i);
    if (KANJI.test(plain[i]) && (STEM.test(before2) || STEM_I.test(before2)) && !NOT_STEM.test(before2)) continue;
    if (/[こそあど]の/.test(before2)) continue; // この前·その日
    if (HONORIFIC.test(plain[i - 1])) {
      const before = plain[i - 2];
      if (before === undefined || !HIRAGANA.test(before)) continue; // 글머리·한자 뒤의 お
      if (PARTICLE_END.test(before)) {
        out.add(i - 1);
        continue;
      }
    }
    out.add(i);
  }
  return out;
}

/** 보이지 않는 이음 문자(U+2060). */
export const JOINER = "\u2060";

/**
 * 루비가 닿은 자리(i 앞)를 이어 붙여야 하는가. 브라우저는 word-break와 상관없이 <ruby> 앞뒤에서
 * 줄을 바꿔 「お/願い」 「読/めません」이 된다 — 어절 머리가 아닌 자리에는 JOINER를 넣어 막는다.
 */
export function needsJoin(plain: string, i: number, breaks: ReadonlySet<number>): boolean {
  if (i <= 0 || i >= plain.length || breaks.has(i)) return false;
  return (HEAD.test(plain[i]) && HIRAGANA.test(plain[i - 1])) || (HIRAGANA.test(plain[i]) && HEAD.test(plain[i - 1]));
}
