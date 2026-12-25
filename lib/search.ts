import { partsOf } from "./kanji-parts";
import { inflectionsOf } from "./inflect";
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
    keys: [...new Set(keys.filter(Boolean).flatMap((k) => [norm(k), raw(k)]))],
  };
}

export function buildIndex(src: SearchSource): SearchEntry[] {
  const out: SearchEntry[] = [];
  for (const c of src.kanji) {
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
  for (const c of src.vocab) {
    out.push(
      entry(
        {
          key: `vocab:${c.id}`,
          subject: "vocab",
          ruby: c.ruby ?? c.word,
          speak: c.word,
          ko: c.koreanMeanings.join(", "),
          extra: [c.reading, c.meanings.join(", ")].filter(Boolean),
        },
        [c.word, c.reading, ...c.koreanMeanings, ...c.meanings],
      ),
    );
    const forms = inflectionsOf(c).map((i) => i.surface);
    if (forms.length) out[out.length - 1].forms = [...new Set(forms.flatMap((f) => [norm(f), raw(f)]))];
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
    if (s) scored.push({ e, s, i });
  });
  scored.sort((a, b) => b.s - a.s || a.i - b.i);
  return { hits: scored.slice(0, limit).map((x) => x.e), total: scored.length };
}
