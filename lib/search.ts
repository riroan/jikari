import { partsOf } from "./kanji-parts";
import { inflectionsOf } from "./inflect";
import { kanjiSpellingPlain } from "./kanji-spelling";
import { toHiragana } from "wanakana";
import { parseMarkup, stripMarkup, type Segment } from "./jp-markup";
import type {
  ExpressionCard,
  GrammarCard,
  KanjiCard,
  SentenceCard,
  VocabCard,
} from "./types";

export type SearchSubject = "kanji" | "vocab" | "sentence" | "expression" | "grammar";

export interface SearchSource {
  kanji: KanjiCard[];
  vocab: VocabCard[];
  sentences: SentenceCard[];
  expressions: ExpressionCard[];
  grammar: GrammarCard[];
}

export interface SearchEntry {
  key: string;
  subject: SearchSubject;
  /** Japanese with optional {漢字|かな} markup — render via RubyText. */
  ruby: string;
  /** Plain Japanese — TTS input. */
  speak: string;
  ko: string;
  /** Extra lines shown when a row is expanded. */
  extra: string[];
  /** 복습 일정 키 (lib/srs cardKey)가 `key`와 다를 때 — 문법은 `grammar:pattern:{id}` / `grammar:particle:{id}`. */
  srsKey?: string;
  /** Normalized match keys (kana → hiragana, lowercased). */
  keys: string[];
  /**
   * 활용형(行った・食べて) — 정확히 같을 때만 맞힌다. 부분 일치까지 넣으면 「ない」 한 번에
   * 모든 동사가 걸린다.
   */
  forms?: string[];
  /** 문형이 문장 속에 나타나는 꼴 — 떨어진 조각은 나온 순서대로 ([["しか","ない"], ["ざるを得なかった"]]). */
  stems?: string[][];
}

export const SUBJECT_LABEL: Record<SearchSubject, string> = {
  kanji: "漢字",
  vocab: "単語",
  sentence: "文",
  expression: "表現",
  grammar: "文法",
};

const raw = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, "");
const norm = (s: string) => toHiragana(raw(s));
/**
 * 카드 쪽 열쇠. toHiragana는 느려서(카드 만 장 + 활용형 4만 개) 바꿀 것이 있는 가타카나에만 쓴다 —
 * 영어 뜻을 가나로 바꾼 꼴(eat → えあt)은 아무도 찾지 않는다.
 */
const cardKeys = (s: string): string[] => {
  const r = raw(s);
  return /[ァ-ヶー]/.test(r) ? [toHiragana(r), r] : [r];
};

function reading(segs: Segment[]): string {
  return segs
    .map((s) =>
      s.kind === "text" ? s.text : s.kind === "ruby" ? s.furigana : reading(s.children),
    )
    .join("");
}

const plain = (markup: string) => stripMarkup(parseMarkup(markup));
const kana = (markup: string) => reading(parseMarkup(markup));
const clean = (r: string) => r.replace(/[.\-]/g, "");

function entry(
  e: Omit<SearchEntry, "keys" | "speak"> & { speak?: string },
  keys: string[],
): SearchEntry {
  return {
    ...e,
    speak: e.speak ?? plain(e.ruby),
    keys: [...new Set(keys.filter(Boolean).flatMap(cardKeys))],
  };
}

export function buildIndex(src: SearchSource): SearchEntry[] {
  const out: SearchEntry[] = [];
  // 같은 점수면 자주 쓰는 것이 위에 온다 (먹다 → 食べる, 食う …)
  const byFreq = <T extends { freq?: number }>(cards: readonly T[]) => [...cards].sort((a, b) => (b.freq ?? 0) - (a.freq ?? 0));
  for (const c of byFreq(src.kanji)) {
    const ons = c.onReadings.map(clean);
    const kuns = c.kunReadings.map(clean);
    out.push(
      entry(
        {
          key: `kanji:${c.id}`,
          subject: "kanji",
          ruby: c.kanji,
          ko: `${c.koreanMeaning} ${c.koreanSound[0] ?? ""}`.trim(), // 훈음 (빌릴 대)
          extra: [
            `音 ${c.onReadings.join("・")}`,
            `訓 ${c.kunReadings.join("・")}`,
            `韓 ${c.koreanHanja} ${c.koreanSound.join("・")}`,
            partsOf(c.kanji).length ? `構 ${partsOf(c.kanji).join(" + ")}` : "",
          ].filter((l) => l && !/^[音訓] $/.test(l)),
        },
        // 부품으로도 찾는다 (言 → 語・話・読)
        [c.kanji, ...ons, ...kuns, c.koreanMeaning, ...c.koreanSound, ...c.meanings, ...partsOf(c.kanji)],
      ),
    );
  }
  for (const c of byFreq(src.vocab)) {
    const spelled = kanjiSpellingPlain(c.word);
    out.push(
      entry(
        {
          key: `vocab:${c.id}`,
          subject: "vocab",
          ruby: c.ruby ?? c.word,
          speak: c.word,
          ko: c.koreanMeanings.join(", "),
          extra: [c.reading, spelled ? `漢 ${spelled}` : "", c.meanings.join(", ")].filter(Boolean),
        },
        [c.word, c.reading, spelled ?? "", ...c.koreanMeanings, ...c.meanings],
      ),
    );
    const forms = [c, ...(spelled ? [{ ...c, word: spelled }] : [])].flatMap(inflectionsOf).map((i) => i.surface);
    if (forms.length) out[out.length - 1].forms = [...new Set(forms.flatMap(cardKeys))];
  }
  for (const c of src.sentences) {
    const blank = /＿+/;
    const ruby = (c.sentenceRuby ?? c.sentence).replace(blank, c.blankRuby ?? c.blank);
    out.push(
      entry(
        { key: `sentence:${c.id}`, subject: "sentence", ruby, ko: c.translation, extra: [] },
        [plain(ruby), kana(ruby), c.translation],
      ),
    );
  }
  for (const c of src.expressions) {
    const ruby = c.ruby ?? c.expression_jp;
    out.push(
      entry(
        {
          key: `expression:${c.id}`,
          subject: "expression",
          ruby,
          speak: c.expression_jp,
          ko: c.translation_ko,
          extra: [c.situation_ko, c.note_ko ?? ""].filter(Boolean),
        },
        [c.expression_jp, kana(ruby), c.translation_ko, c.situation_ko],
      ),
    );
  }
  for (const c of src.grammar) {
    if (c.type === "pattern") {
      const ex = c.examples[0];
      out.push(
        entry(
          {
            key: `grammar:${c.id}`,
            srsKey: `grammar:pattern:${c.id}`,
            subject: "grammar",
            ruby: c.pattern,
            speak: c.pattern.replace(/[〜~]/g, ""),
            ko: c.meaningKo,
            extra: [c.koreanStructure, ex ? `${plain(ex.jp)} — ${ex.ko}` : ""].filter(Boolean),
          },
          [c.pattern.replace(/[〜~]/g, ""), c.meaningKo, c.koreanStructure],
        ),
      );
      out[out.length - 1].stems = [
        ...c.pattern.replace(/\(.*?\)/g, "").split(/[/・]/).map((v) => [raw(v).replace(/[〜~←]/g, "")]),
        ...c.examples.map((x) => [...x.jp.matchAll(/\[\[(.+?)\]\]/g)].map((m) => raw(plain(m[1])))),
      ]
        .filter((s) => s.join("").length >= 3); // と·ので처럼 짧은 꼴은 아무 데나 걸린다
    } else {
      const ex = c.examples[0];
      out.push(
        entry(
          {
            key: `grammar:${c.id}`,
            srsKey: `grammar:particle:${c.id}`,
            subject: "grammar",
            ruby: c.particles.join("・"),
            speak: c.particles.join("と"),
            ko: c.rule,
            extra: ex ? [`${plain(ex.jp)} — ${ex.ko}`] : [],
          },
          [...c.particles, c.rule],
        ),
      );
    }
  }
  return out;
}

/** 3 exact (한자의 한국어 음은 search에서 2.5로 내린다), 2 prefix, 1 contains, 0 miss — best across keys and query variants. */
function score(keys: string[], qs: string[]): number {
  let best = 0;
  for (const k of keys)
    for (const q of qs) {
      if (k === q) return 3;
      if (k.startsWith(q)) best = Math.max(best, 2);
      else if (best < 1 && k.includes(q)) best = 1;
    }
  return best;
}

export function search(
  index: SearchEntry[],
  query: string,
  limit = 30,
): { hits: SearchEntry[]; total: number } {
  const q = norm(query);
  if (!q) return { hits: [], total: 0 };
  // Romaji input also matches as-is against English meanings.
  const qs = [...new Set([q, raw(query)])];
  const scored: { e: SearchEntry; s: number; i: number }[] = [];
  index.forEach((e, i) => {
    let s = e.forms?.some((f) => qs.includes(f)) ? 3 : score(e.keys, qs);
    // 「약」이면 뜻이 약인 薬가 음만 약인 弱·約·若보다 먼저다
    if (s === 3 && e.subject === "kanji" && /^[가-힣]+$/.test(q) && raw(e.ko.split(" ")[0]) !== q) s = 2.5;
    // 「クラス」이면 같은 소리의 暮(くら)す보다 적은 그대로인 단어가 먼저다
    if (s === 3 && raw(e.speak) === raw(query)) s = 3.5;
    if (s) scored.push({ e, s, i });
  });
  scored.sort((a, b) => b.s - a.s || a.i - b.i);
  return { hits: scored.slice(0, limit).map((x) => x.e), total: scored.length };
}

const HAN = /\p{Script=Han}/u;
const surfaceMaps = new WeakMap<SearchEntry[], Map<string, SearchEntry[]>>();

/** 문장에 나올 수 있는 꼴(원형·활용형·ます를 뗀 꼴) → 단어 카드들 */
function surfaceMap(index: SearchEntry[]): Map<string, SearchEntry[]> {
  const cached = surfaceMaps.get(index);
  if (cached) return cached;
  const map = new Map<string, SearchEntry[]>();
  for (const e of index) {
    if (e.subject === "expression") {
      // すみません·お願いします처럼 통째로 쓰는 말 (구두점은 떼고)
      const s = raw(e.speak).replace(/[。、！？!?…〜~]/g, "");
      if (s.length >= 4) map.set(s, [e]);
      continue;
    }
    if (e.subject !== "vocab") continue;
    const forms = e.forms ?? [];
    const stems = forms.filter((f) => /(ます|ない)$/.test(f)).map((f) => f.slice(0, -2)); // 信じ(がたい) · 帰ら(なきゃ)
    const spelled = e.extra.find((x) => x.startsWith("漢 "))?.slice(2) ?? "";
    for (const s of new Set([raw(e.speak), spelled, ...forms, ...stems])) {
      if (!s) continue;
      const list = map.get(s);
      if (list) list.push(e);
      else map.set(s, [e]);
    }
  }
  map.set("すみません", []); // 澄む·済む의 정중 부정과 글자가 같다 — 인사말이니 통째로 건너뛴다
  surfaceMaps.set(index, map);
  return map;
}

/**
 * 붙여 넣은 문장을 아는 말로 나눈다 — 카드가 통째로 맞지 않을 때 쓴다. 왼쪽부터 가장 긴 단어를
 * 집고, 단어에 안 든 한자는 한자 카드로, 문형은 예문에 표시된 꼴로 찾는다. 문장에 나온 순서.
 */
export function dissect(index: SearchEntry[], sentence: string): SearchEntry[] {
  const text = raw(sentence);
  if (text.length < 3 || !/[ぁ-ヿ\p{Script=Han}]/u.test(text)) return [];
  const map = surfaceMap(index);
  const hits: { e: SearchEntry; at: number; len: number }[] = [];
  const hasHan = HAN.test(text);
    for (let i = 0; i < text.length; ) {
    let found = 0;
    for (let n = Math.min(14, text.length - i); n > 0 && !found; n--) {
      const s = text.slice(i, i + n);
      const cards = map.get(s);
      if (!cards) continue;
      if (cards.length === 0) {
        found = n;
        break;
      }
      if (!HAN.test(s)) {
        // 가나만으로는 우연히 걸리기 쉽다 — 세 글자부터, 한자 섞인 글에서는 가나로 쓰는 단어만
        if (n < 3) continue;
        const own = hasHan ? cards.filter((e) => !HAN.test(e.speak)) : cards;
        if (!own.length) continue;
        own.slice(0, 2).forEach((e) => hits.push({ e, at: i, len: n }));
      } else {
        // 한 글자 한자는 양옆이 한자가 아닐 때만 (会社員 속 員은 아래에서 한자 카드로)
        if (n === 1 && (HAN.test(text[i - 1] ?? "") || HAN.test(text[i + 1] ?? ""))) continue;
        cards.slice(0, 2).forEach((e) => hits.push({ e, at: i, len: n }));
      }
      found = n;
    }
    if (!found) {
      const ch = String.fromCodePoint(text.codePointAt(i)!);
      if (HAN.test(ch)) {
        const k = index.find((e) => e.subject === "kanji" && e.ruby === ch);
        if (k) hits.push({ e: k, at: i, len: ch.length });
      }
      found = ch.length;
    }
    i += found;
  }
  const grammar: { e: SearchEntry; at: number; len: number }[] = [];
  for (const e of index) {
    let best: { at: number; len: number } | null = null;
    for (const stem of e.stems ?? []) {
      let from = 0;
      let at = -1;
      for (const part of stem) {
        const p = text.indexOf(part, from);
        if (p < 0) {
          at = -1;
          break;
        }
        if (at < 0) at = p;
        from = p + part.length;
      }
      if (at >= 0 && (!best || from - at > best.len)) best = { at, len: from - at };
    }
    if (best) grammar.push({ e, ...best });
  }
  // 더 긴 문형 안에 통째로 든 짧은 문형은 뺀다 (ざるを得ない 속 ない)
  const own = grammar.filter((g) => !grammar.some((o) => o !== g && o.len > g.len && o.at <= g.at && g.at + g.len <= o.at + o.len));
  const seen = new Set<string>();
  return [...hits, ...own].sort((a, b) => a.at - b.at).flatMap(({ e }) => (seen.has(e.key) ? [] : (seen.add(e.key), [e])));
}
