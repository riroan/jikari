import { parseMarkup, stripMarkup } from "./jp-markup";
import { headOf, readsAs, unpackRuby } from "./ruby-reading";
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

function found(text: string, n: string, isStem: boolean, conj: boolean, reads: (at: number) => boolean): boolean {
  // ponytail: kana-only words of 1-2 chars are too ambiguous (いる in はいる) — skipped.
  if (n.length === 0 || (KANA_ONLY.test(n) && n.length < 3)) return false;
  for (let i = text.indexOf(n); i !== -1; i = text.indexOf(n, i + 1)) {
    if (!reads(i)) continue;
    // conjugated form of a 1-kanji verb (行った) must not sit inside a compound (銀行った).
    if (conj && KANJI.test(n[0]) && !KANJI.test(n[1]) && KANJI.test(text[i - 1] ?? "")) continue;
    if (n.length > 1) return true;
    // 1-char kanji (本, 行): not part of a compound (日本, 銀行); stems must be followed by kana.
    const before = text[i - 1] ?? "";
    const after = text[i + 1] ?? "";
    // 口コミ(후기)는 口(입)의 예문이 아니다
    if (KANJI.test(before) || KANJI.test(after) || KATAKANA.test(after)) continue;
    if (isStem && !HIRAGANA.test(after)) continue;
    return true;
  }
  return false;
}

/** 이 단어의 예문: 이 단어를 묻는 문장 먼저, 그다음 본문에 나오는 문장. 각각 `index`의 순서(쉬운 것부터). */
export function findExamples(
  vocab: Pick<VocabCard, "word" | "verbGroup" | "adjGroup"> & { reading?: string },
  index: Example[],
  max = 2,
): Example[] {
  const ns = needles(vocab);
  const head = vocab.reading && KANJI.test(vocab.word) ? headOf({ word: vocab.word, reading: vocab.reading }) : null;
  const asked: Example[] = [];
  const inText: Example[] = [];
  for (const ex of index) {
    // 후리가나가 다르면 다른 단어다 (루비는 걸린 문장에서만 푼다)
    let units: ReturnType<typeof unpackRuby>["units"] | null = null;
    const reads = (at: number) => readsAs(head, ex.plain, (units ??= unpackRuby(ex.ruby.replace(/\[\[|\]\]/g, "")).units), at);
    if (ex.blank === vocab.word && reads(ex.plain.indexOf(vocab.word))) {
      asked.push(ex);
      if (asked.length >= max) break;
    } else if (inText.length < max && ns.some((n, i) => found(ex.plain, n, i === 1, i > 1, reads))) {
      inText.push(ex);
    }
  }
  return [...asked, ...inText].slice(0, max);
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
