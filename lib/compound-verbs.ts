import { conjugate } from "@/lib/conjugation";
import type { VocabCard } from "@/lib/types";

/**
 * 복합동사(ます형 어간 + 뒷동사)의 짜임.
 * 話し合う → 話す의 어간 話し + 合う(서로 ~하다).
 * 뒷동사가 아래 목록에 있고 앞부분이 실제 단어 카드의 ます형 어간일 때만 나눈다.
 */
export const COMPOUND_SUFFIXES: readonly { suffix: string; reading: string; gloss: string }[] = [
  { suffix: "合う", reading: "あう", gloss: "서로 〜하다" },
  { suffix: "出す", reading: "だす", gloss: "〜하기 시작하다 · 밖으로 〜하다" },
  { suffix: "直す", reading: "なおす", gloss: "다시 〜하다" },
  { suffix: "切る", reading: "きる", gloss: "끝까지 〜하다" },
  { suffix: "続ける", reading: "つづける", gloss: "계속 〜하다" },
  { suffix: "かける", reading: "かける", gloss: "〜하다 말다 · 상대에게 〜하다" },
  { suffix: "込む", reading: "こむ", gloss: "안으로 〜하다" },
  { suffix: "換える", reading: "かえる", gloss: "바꿔 〜하다" },
  { suffix: "替える", reading: "かえる", gloss: "갈아 〜하다" },
  { suffix: "過ぎる", reading: "すぎる", gloss: "지나쳐 〜하다" },
  { suffix: "切れる", reading: "きれる", gloss: "다 〜되어 없다" },
  { suffix: "遅れる", reading: "おくれる", gloss: "〜할 때를 놓치다" },
  { suffix: "忘れる", reading: "わすれる", gloss: "〜하는 것을 깜빡하다" },
  { suffix: "始める", reading: "はじめる", gloss: "〜하기 시작하다" },
  { suffix: "終わる", reading: "おわる", gloss: "다 〜하다" },
];

/** 뒷동사 모양은 같지만 복합동사로 읽으면 틀리는 단어 (出かける = 외출하다). */
const NOT_COMPOUND = new Set(["出かける"]);

export interface CompoundParts {
  /** 앞 동사 카드 (話す) */
  head: VocabCard;
  /** 단어 속 앞 동사의 꼴 (話し) */
  stem: string;
  suffix: string;
  reading: string;
  gloss: string;
}

function masuStem(v: VocabCard, text = v.word): string | null {
  if (!v.verbGroup || v.verbGroup === "not_verb") return null;
  try {
    const m = conjugate(text, v.verbGroup, "masu");
    return m.endsWith("ます") ? m.slice(0, -2) : null;
  } catch {
    return null;
  }
}

export function compoundParts(card: VocabCard, vocab: readonly VocabCard[]): CompoundParts | null {
  if (!card.verbGroup || card.verbGroup === "not_verb" || NOT_COMPOUND.has(card.word)) return null;
  for (const s of COMPOUND_SUFFIXES) {
    if (!card.word.endsWith(s.suffix) || card.word.length <= s.suffix.length) continue;
    const stem = card.word.slice(0, -s.suffix.length);
    // 같은 한자 어간이 여럿이면 (降り: 降る / 降りる) 읽기로 가린다 — ふりだす의 ふり는 降る
    const stemReading = card.reading.endsWith(s.reading) ? card.reading.slice(0, -s.reading.length) : null;
    const head = vocab.find(
      (v) =>
        v.word !== card.word &&
        masuStem(v) === stem &&
        (stemReading === null || masuStem(v, v.reading) === stemReading),
    );
    if (head) return { head, stem, suffix: s.suffix, reading: s.reading, gloss: s.gloss };
  }
  return null;
}

/** 복합동사 문형 카드 → 그 뒷동사(들). 문형 카드에서 "이 짜임의 단어"를 모을 때 쓴다. */
export const SUFFIX_OF_PATTERN: Readonly<Record<string, readonly string[]>> = {
  "pattern-au": ["合う"],
  "pattern-dasu": ["出す"],
  "pattern-naosu": ["直す"],
  "pattern-kiru": ["切る"],
  "pattern-tsuzukeru": ["続ける"],
  "pattern-kakeru": ["かける"],
  "pattern-komu": ["込む"],
  "pattern-kaeru": ["換える", "替える"],
  "pattern-kireru": ["切れる"],
  "pattern-okureru": ["遅れる"],
  "pattern-wasureru": ["忘れる"],
  "pattern-hajimeru": ["始める"],
  "pattern-owaru": ["終わる"],
  "pattern-sugiru": ["過ぎる"],
};

/** 그 문형의 뒷동사로 끝나는 복합동사 단어들 (단어장 순서). */
export function compoundWordsFor(grammarId: string, vocab: readonly VocabCard[]): VocabCard[] {
  const suffixes = SUFFIX_OF_PATTERN[grammarId];
  if (!suffixes) return [];
  return vocab.filter((v) => {
    const s = compoundParts(v, vocab)?.suffix;
    return s !== undefined && suffixes.includes(s);
  });
}
