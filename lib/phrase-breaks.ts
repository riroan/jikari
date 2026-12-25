import { stripMarkup, type Segment } from "./jp-markup";

/**
 * 일본어 줄바꿈 자리 — 어절(文節)의 머리로 보이는 곳만 고른다.
 *
 * 브라우저는 일본어를 아무 글자 사이에서나 끊어 「つもりで/す」가 된다. 한자·가타카나·숫자는
 * 대개 어절의 머리에 오므로, 히라가나 바로 뒤에 그런 글자가 오는 자리만 허용해도 거의
 * 「週末は/友達と/山へ/紅葉を/見に/行くつもりです」로 끊긴다. 사전도 라이브러리도 필요 없다.
 * 구두점 뒤는 phraseStarts에서 더한다 — 사파리는 break-keep이면 「、」 뒤에서도 끊지 않는다.
 */

const HEAD = /[一-鿿々〆ァ-ヺ0-9０-９A-Za-z＿「『（]/;
const HIRAGANA = /[ぁ-ゖ]/;
/** お米·ご飯의 お/ご는 뒤 글자에 붙인다. 앞이 조사처럼 끝날 때만 — 「りんご」의 ご는 아니다. */
const HONORIFIC = /[おご]/;
const PARTICLE_END = /[はがをにへとでもやかのてく]/;

const COUNTER = /[月所国年条]/;
const NUMBER = /[0-9０-９一二三四五六七八九十百何数]/;

const KANJI = /[一-鿿々]/;
/** 食べ物·使い切る·乗り換え처럼 한자 사이에 낀 연용형 어미 한 글자. 조사(に·へ·で·て)는 뺀다. */
const STEM = /[一-鿿][きしちみりぎじびえけせねめれげぜべ]$/;
/** い는 형용사(高い枕)가 훨씬 많으므로 う동사 어간만: 使い切る·思い出す·買い物 */
const STEM_I = /[使言思買追払会合吸洗習違扱添拾縫]い$/;
const NOT_STEM = /(少し|同じ)$/;

/** 히라가나로만 쓰지만 어절 머리인 말 — 없으면 「ありがとうございます」가 아무 데서나 끊긴다.
 *  「まで」 뒤에 조사가 아닌 가나가 오면 새 말이다 (最後まで/あきらめない). */
const KANA_HEAD = /(?<=[ぁ-ゖ])(?:ありがとう|ございま|ください|くださ[るっ]|いただ[きけいく]|よろし|ちょっと)|(?<=まで)[ぁ-ゖ](?<![もにはのがをでだしかよねとじなさす])/g;

/** 조사 뒤에서만 어절 머리로 보는 말. 앞을 안 보면 「などの」 「ほどこす」도 걸린다. */
const KANA_WORD =
  /(?<=[はがをにでもら＿])(?:いらっしゃ|おっしゃ|とても|どこ|だれ|どの|どう|たくさん|いっぱい|おいし[いくかそ]|わか[らりっる]|かかり|あり[まが]|あいさつ|うれし|きれい)|(?<=(?:こと|よう)に)[しな](?=[てたまなるっりけいよ])|(?<=[てで])しま[いっうえわ]|(?<=[たるいな])(?:ほうが|おそれ|わけに)/g;

/** 줄을 바꿔도 되는 위치(그 글자 앞) 모음. `plain`은 루비를 뺀 글. */
export function phraseBreaks(plain: string): Set<number> {
  const out = new Set<number>();
  for (let i = 1; i < plain.length; i++) {
    if (!HEAD.test(plain[i]) || !HIRAGANA.test(plain[i - 1])) continue;
    if (plain[i - 1] === "か" && COUNTER.test(plain[i]) && NUMBER.test(plain[i - 2] ?? "")) continue; // 一か月
    const before2 = plain.slice(Math.max(0, i - 2), i);
    if (KANJI.test(plain[i]) && (STEM.test(before2) || STEM_I.test(before2)) && !NOT_STEM.test(before2)) continue;
    // この前·その日. 「などの」 「ほどの」 「ねこの」는 아니다
    if (/[こそあど]の/.test(before2) && !/[なほね]/.test(plain[i - 3] ?? "")) continue;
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
  for (const re of [KANA_HEAD, KANA_WORD]) for (const m of plain.matchAll(re)) out.add(m.index);
  return out;
}

/** 구두점 뒤·띄어쓰기 앞뒤까지 더한, 어절이 시작되는 모든 자리(0 포함). */
export function phraseStarts(plain: string): Set<number> {
  const out = phraseBreaks(plain);
  out.add(0);
  for (let i = 1; i < plain.length; i++) {
    const prev = plain[i - 1];
    if (/\s/.test(prev) !== /\s/.test(plain[i])) out.add(i);
    else if (/[、。！？!?…·・]/.test(prev) && !/[、。！？!?…」』）)·・]/.test(plain[i])) out.add(i);
    else if (/[(（]/.test(plain[i]) && /[ぁ-ヺ一-鿿々]/.test(prev)) out.add(i); // 見える(怒って…
    else if (/[」』）)]/.test(prev) && HEAD.test(plain[i])) out.add(i);
  }
  return out;
}

/**
 * 마크업 조각을 어절로 묶는다. 브라우저는 word-break와 상관없이 <ruby>·<button> 앞뒤에서 줄을 바꿔
 * 「お/願い」 「色/を」가 되므로(사파리는 U+2060도 무시한다), 그리는 쪽에서 어절째 inline-block으로 둔다.
 */
export function splitPhrases(segments: Segment[]): Segment[][] {
  const starts = phraseStarts(stripMarkup(segments));
  const walk = (segs: Segment[], offset: number): Segment[][] => {
    const out: Segment[][] = [[]];
    let at = offset;
    const open = () => {
      if (starts.has(at) && out[out.length - 1].length) out.push([]);
    };
    for (const seg of segs) {
      if (seg.kind === "text") {
        let from = 0;
        for (let i = 0; i <= seg.text.length; i++) {
          if (i < seg.text.length && !(i > from && starts.has(at + i))) continue;
          if (i > from) {
            const piece = { kind: "text", text: seg.text.slice(from, i) } as const;
            if (starts.has(at + from) && out[out.length - 1].length) out.push([]);
            out[out.length - 1].push(piece);
            from = i;
          }
        }
        at += seg.text.length;
      } else if (seg.kind === "ruby") {
        open();
        out[out.length - 1].push(seg);
        at += seg.base.length;
      } else {
        // 짧은 문형 강조는 쪼개지 않는다. 긴 강조만 어절마다 나눠 칠한다.
        const length = stripMarkup(seg.children).length;
        const parts = length <= SHORT_MARK ? [seg.children] : walk(seg.children, at);
        open();
        parts.forEach((children, i) => {
          if (i > 0) out.push([]);
          out[out.length - 1].push({ kind: "highlight", children });
        });
        at += length;
      }
    }
    return out;
  };
  return walk(segments, 0);
}

/** 이 길이까지의 문형 강조는 줄 끝에서 갈라지지 않는다. */
export const SHORT_MARK = 8;
