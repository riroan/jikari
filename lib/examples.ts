import { parseMarkup, stripMarkup } from "./jp-markup";
import { headOf, readsAs, unpackRuby, type Unit } from "./ruby-reading";
import type { ExpressionCard, GrammarCard, SentenceCard, VocabCard } from "./types";

export interface Example {
  ruby: string; // with furigana markup (or plain)
  ko: string;
  plain: string; // markup-stripped, used for matching + TTS
  /** 문장 카드의 빈칸 정답 — 이 단어의 예문임이 확실하다 (そこ·米처럼 본문 검색으로는 못 찾는 말) */
  blank?: string;
}

const KANJI = /[一-鿿々]/;
const HIRAGANA = /[ぁ-ゖ]/;
const KANA_ONLY = /^[ぁ-ヿ]+$/;
const KATAKANA = /[ァ-ヶー]/;
const NUMBER = /[一二三四五六七八九十百千万]/;
const BLANK = /＿+/;

/** 일상표현에는 급수가 없다 — 중간쯤으로 친다. */
const EXPRESSION_LEVEL = 4;

const plain = (s: string) => stripMarkup(parseMarkup(s));

/** Build the searchable list once per (sentences, expressions) pair — 쉬운 문장, 짧은 문장부터. */
export function buildExampleIndex(
  sentences: SentenceCard[],
  expressions: ExpressionCard[],
): Example[] {
  const out: (Example & { level: number })[] = [];
  for (const s of sentences) {
    const ruby = (s.sentenceRuby ?? s.sentence).replace(BLANK, s.blankRuby ?? s.blank);
    out.push({ ruby, ko: s.translation, plain: plain(ruby), blank: s.blank, level: s.jlptLevel });
  }
  for (const e of expressions) {
    const ruby = e.ruby ?? e.expression_jp;
    out.push({ ruby, ko: e.translation_ko, plain: plain(ruby), level: EXPRESSION_LEVEL });
  }
  return out.sort((a, b) => b.level - a.level || a.plain.length - b.plain.length);
}

let cache: { s: SentenceCard[]; e: ExpressionCard[]; idx: Example[] } | null = null;
export function getExampleIndex(sentences: SentenceCard[], expressions: ExpressionCard[]) {
  if (!cache || cache.s !== sentences || cache.e !== expressions) {
    cache = { s: sentences, e: expressions, idx: buildExampleIndex(sentences, expressions) };
  }
  return cache.idx;
}

// godan dictionary ending -> te/ta endings (sound changes).
const GODAN_TE_TA: Record<string, [string, string]> = {
  う: ["って", "った"], つ: ["って", "った"], る: ["って", "った"],
  む: ["んで", "んだ"], ぶ: ["んで", "んだ"], ぬ: ["んで", "んだ"],
  く: ["いて", "いた"], ぐ: ["いで", "いだ"], す: ["して", "した"],
};

// godan dictionary ending -> い段 (ます형 어간 끝)
const GODAN_I: Record<string, string> = {
  う: "い", つ: "ち", る: "り", む: "み", ぶ: "び", ぬ: "に", く: "き", ぐ: "ぎ", す: "し",
};

/** Full te/ta forms of a godan verb. Needs a kanji stem: kana-only (ある→あった, いう→いって) is too ambiguous. */
export function godanTeTaForms(word: string): string[] {
  const stem = word.slice(0, -1);
  // 가나만인 짧은 동사 (ある·いう)는 다른 말 속에 너무 흔하다. なくす·もらう처럼 3자 이상만
  if (!KANJI.test(stem) && word.length < 3) return [];
  if (word.endsWith("行く")) return [stem + "って", stem + "った"]; // 行く: irregular (not 行いて)
  const forms = (GODAN_TE_TA[word.slice(-1)] ?? []).map((e) => stem + e);
  // 가나만이면 〜かった는 い형용사 과거와 겹친다 (しかった ⊂ うれしかった)
  return KANJI.test(stem) ? forms : forms.filter((f) => !f.endsWith("かった"));
}

/** Strings to look for: the word, plus the dictionary-form stem for verbs/i-adjectives. */
function needles(v: Pick<VocabCard, "word" | "verbGroup" | "adjGroup">): string[] {
  const w = v.word;
  const out = [w];
  if (v.verbGroup && v.verbGroup !== "not_verb") {
    out.push(w.endsWith("する") ? w.slice(0, -2) : w.slice(0, -1));
    // te/ta forms (index >= 2) are full strings, not stems.
    if (v.verbGroup === "godan") {
      out.push(...godanTeTaForms(w));
      // 가나만인 5그룹 (いたす·おる): て·た형은 못 찾거나 짧으니 ます형 그대로 (いたします·おります)
      const i = GODAN_I[w.slice(-1)];
      if (KANA_ONLY.test(w) && i) out.push(w.slice(0, -1) + i + "ます");
    }
    // 가나만인 2그룹 (つける): 어간 つけ는 짧아 못 찾으니 활용꼴 그대로
    else if (v.verbGroup === "ichidan" && KANA_ONLY.test(w) && w.length >= 3) {
      const stem = w.slice(0, -1);
      out.push(...["て", "た", "ます", "ない"].map((e) => stem + e));
    }
  } else if (v.adjGroup === "i_adj" && w.endsWith("い")) {
    out.push(w.slice(0, -1));
  }
  return out;
}

// godan dictionary ending -> 어간 뒤에 올 수 있는 글자 (음편은 godanTeTaForms가 맡는다)
const GODAN_ROW: Record<string, string> = {
  う: "わいうえお", つ: "たちつてと", る: "らりるれろ", む: "まみむめも", ぶ: "ばびぶべぼ",
  ぬ: "なにぬねの", く: "かきくけこ", ぐ: "がぎぐげご", す: "さしすせそ",
};

type Word = Pick<VocabCard, "word" | "verbGroup" | "adjGroup"> & { reading?: string };
const NONE = 0, WEAK = 1, SURE = 2;

/**
 * 어간만 맞은 자리가 정말 이 단어의 활용인가: 戻す의 戻은 戻った에도, 楽しむ의 楽し는 楽しい에도 걸린다.
 * 다른 단어일 수도 있는 꼴(生まれた는 生む의 수동? 飾り는 명사?)은 WEAK.
 */
function stemFit(v: Word, text: string, end: number): number {
  const [a, b] = [text[end] ?? "", text[end + 1] ?? ""];
  if (v.verbGroup === "godan") {
    const col = (GODAN_ROW[v.word.slice(-1)] ?? "").indexOf(a);
    if (col < 0 || !a) return NONE;
    // あ단은 ない·ず·れる·せる, お단은 う만 잇는다 (減らす는 減る가, 積もる는 積む가 아니다)
    if (col === 0 && !/[なずぬれせ]/.test(b)) return NONE;
    if (col === 4 && b !== "う") return NONE;
    const passive = col === 0 && /[れせ]/.test(b);
    const potential = col === 3 && /[るたてなま]/.test(b);
    const noun = col === 1 && (!b || !HIRAGANA.test(b) || /[をがはのもとで]/.test(b));
    return passive || potential || noun ? WEAK : SURE;
  }
  if (v.verbGroup === "ichidan") return /[るてたなまられろよそずぬ]/.test(a) ? SURE : a === "ば" ? NONE : WEAK; // 締め切り·早めに·例えば
  if (v.verbGroup === "irregular" && v.word.endsWith("する")) return /[さしすせで]/.test(a) ? SURE : WEAK;
  if (v.adjGroup === "i_adj") return /[いくかけさそ]/.test(a) ? SURE : NONE;
  return SURE;
}

/** needle이 문장에 이 단어로 나오는가 — 더 긴 말의 일부(契約書 속 契約)이거나 다른 단어일 수 있으면 WEAK. */
function found(v: Word, ex: Example, n: string, isStem: boolean, reads: (at: number) => boolean, units: () => Unit[]): number {
  const text = ex.plain;
  // ponytail: kana-only words of 1-2 chars are too ambiguous (いる in はいる) — skipped.
  if (n.length === 0 || (KANA_ONLY.test(n) && n.length < 3)) return NONE;
  let best = NONE;
  for (let i = text.indexOf(n); i !== -1 && best < SURE; i = text.indexOf(n, i + 1)) {
    if (!reads(i)) continue;
    const end = i + n.length;
    const before = text[i - 1] ?? "";
    const after = text[end] ?? "";
    let fit = isStem ? stemFit(v, text, end) : SURE;
    if (KANJI.test(n[0]) && KANJI.test(before)) {
      // 한자 하나로 시작하는 말이 한자 뒤에 붙으면 다른 단어다 (銀行った, 天気がいい, 出席を取る)
      if (!KANJI.test(n[1] ?? "")) continue;
      // 二十四時間 속 四時, 十九日 속 九日
      if (NUMBER.test(n[0]) && NUMBER.test(before)) continue;
      // 앞 단어에 걸쳐 있으면 우연이다 (毎日|本 속 日本, 羽毛|布団 속 毛布)
      if (units().some((u) => u.at < i && i < u.at + u.len && u.at + u.len < end)) continue;
      fit = Math.min(fit, WEAK);
    }
    if (KANJI.test(n.at(-1)!) && KANJI.test(after)) {
      if (n.length === 1) continue;
      fit = Math.min(fit, WEAK);
    }
    // 가타카나 말은 이어지면 더 긴 말이다 (プリント 속 プリン)
    if ((KATAKANA.test(n[0]) && KATAKANA.test(before)) || (KATAKANA.test(n.at(-1)!) && KATAKANA.test(after))) fit = Math.min(fit, WEAK);
    // 짧은 히라가나 말은 조사 뒤가 아니면 우연일 수 있다 (ください 속 ださい, そうざい 속 うざい)
    if (n.length === 3 && /^[ぁ-ゖ]+$/.test(n) && HIRAGANA.test(before) && !/[はがをにでともの、]/.test(before)) fit = Math.min(fit, WEAK);
    if (n.length === 1) {
      // 1-char kanji (本, 行): stems must be followed by kana. 口コミ(후기)는 口(입)의 예문이 아니다
      if (KATAKANA.test(after) || (isStem && !HIRAGANA.test(after))) continue;
    }
    best = Math.max(best, fit);
  }
  return best;
}

/**
 * 이 단어의 예문: 이 단어를 묻는 문장 먼저, 그다음 본문에 나오는 문장. 각각 `index`의 순서(쉬운 것부터).
 * 합성어 속이거나 다른 단어일 수도 있는 문장은 확실한 예문이 하나도 없을 때만 쓴다.
 */
export function findExamples(vocab: Word, index: Example[], max = 2): Example[] {
  const ns = needles(vocab);
  const conjugates = (vocab.verbGroup && vocab.verbGroup !== "not_verb") || vocab.adjGroup === "i_adj";
  const head = vocab.reading && KANJI.test(vocab.word) ? headOf({ word: vocab.word, reading: vocab.reading }) : null;
  const asked: Example[] = [];
  const sure: Example[] = [];
  const weak: Example[] = [];
  for (const ex of index) {
    // 후리가나가 다르면 다른 단어다 (루비는 걸린 문장에서만 푼다)
    let cached: Unit[] | null = null;
    const units = () => (cached ??= unpackRuby(ex.ruby.replace(/\[\[|\]\]/g, "")).units);
    const reads = (at: number) => readsAs(head, ex.plain, units(), at);
    if (ex.blank === vocab.word && reads(ex.plain.indexOf(vocab.word))) {
      asked.push(ex);
      if (asked.length >= max) break;
    } else if (sure.length < max) {
      const fit = Math.max(...ns.map((n, i) => found(vocab, ex, n, i === 1 && !!conjugates, reads, units)));
      if (fit === SURE) sure.push(ex);
      else if (fit === WEAK && weak.length < max) weak.push(ex);
    }
  }
  const good = [...asked, ...sure];
  return (good.length ? good : weak).slice(0, max);
}

let extraCache: { g: readonly GrammarCard[]; idx: Example[] } | null = null;
/**
 * 문장·표현에 예문이 없는 단어를 문법 예문과 짧은 글에서 하나 채운다.
 * 가나뿐인 접속사는 다른 말 속에 걸리고(それに ⊂ それにしても), 문형에 쓰이는 단어는
 * 뜻이 달라서(一方 한편 ≠ 〜一方だ ~하기만 한다) 뺀다.
 */
export function findExtraExample(
  vocab: Parameters<typeof findExamples>[0],
  grammar: readonly GrammarCard[],
  passages: readonly { lines: readonly (readonly string[])[] }[],
): Example[] {
  if (!KANJI.test(vocab.word)) return [];
  if (grammar.some((g) => g.type === "pattern" && g.pattern.includes(vocab.word))) return [];
  if (extraCache?.g !== grammar) {
    const rows = [...grammar.flatMap((g) => g.examples.map((e) => [e.jp, e.ko])), ...passages.flatMap((p) => p.lines)];
    extraCache = {
      g: grammar,
      idx: rows.map(([jp, ko]) => {
        const ruby = jp.replace(/\[\[|\]\]/g, ""); // [[강조]]는 그 문형을 위한 것
        return { ruby, ko, plain: plain(ruby) };
      }),
    };
  }
  return findExamples(vocab, extraCache.idx, 1);
}
