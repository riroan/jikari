import "server-only";
import type { RowDataPacket } from "mysql2";
import kanjiFreq from "@/data/kanji-freq.json";
import vocabFreq from "@/data/vocab-freq.json";
import { getPool } from "./client";
import { parseJson } from "./util";
import type {
  AdjGroup,
  JLPTLevel,
  KanjiCard,
  SentenceCard,
  SentenceCategory,
  VerbGroup,
  VocabCard,
} from "../types";

export async function getAllKanji(): Promise<KanjiCard[]> {
  const [rows] = await getPool().query<RowDataPacket[]>(
    "SELECT id, kanji, on_readings, kun_readings, meanings, jlpt_level, korean_hanja, korean_sound, korean_meaning FROM kanji_cards ORDER BY id"
  );
  return rows.map((r) => ({
    id: r.id as string,
    kanji: r.kanji as string,
    onReadings: parseJson<string[]>(r.on_readings, []),
    kunReadings: parseJson<string[]>(r.kun_readings, []),
    meanings: parseJson<string[]>(r.meanings, []),
    jlptLevel: r.jlpt_level as JLPTLevel,
    koreanHanja: r.korean_hanja as string,
    koreanSound: parseJson<string[]>(r.korean_sound, []),
    koreanMeaning: r.korean_meaning as string,
    freq: (kanjiFreq as Record<string, number>)[r.kanji as string],
  }));
}

const VERB_GROUPS: readonly VerbGroup[] = [
  "godan",
  "ichidan",
  "irregular",
  "not_verb",
];

const ADJ_GROUPS: readonly AdjGroup[] = ["i_adj", "na_adj", "not_adj"];

function parseVerbGroup(value: unknown): VerbGroup | undefined {
  if (typeof value !== "string") return undefined;
  return (VERB_GROUPS as readonly string[]).includes(value)
    ? (value as VerbGroup)
    : undefined;
}

function parseAdjGroup(value: unknown): AdjGroup | undefined {
  if (typeof value !== "string") return undefined;
  return (ADJ_GROUPS as readonly string[]).includes(value)
    ? (value as AdjGroup)
    : undefined;
}

export async function getAllVocab(): Promise<VocabCard[]> {
  const [rows] = await getPool().query<RowDataPacket[]>(
    "SELECT id, word, reading, meanings, korean_meanings, ruby, jlpt_level, verb_group, adj_group FROM vocab_cards ORDER BY id"
  );
  return rows.map((r) => ({
    id: r.id as string,
    word: r.word as string,
    reading: r.reading as string,
    meanings: parseJson<string[]>(r.meanings, []),
    koreanMeanings: parseJson<string[]>(r.korean_meanings, []),
    ruby: (r.ruby as string | null) ?? undefined,
    jlptLevel: r.jlpt_level as JLPTLevel,
    verbGroup: parseVerbGroup(r.verb_group),
    adjGroup: parseAdjGroup(r.adj_group),
    freq: (vocabFreq as Record<string, number>)[r.word as string],
  }));
}

export async function getAllSentences(): Promise<SentenceCard[]> {
  const [rows] = await getPool().query<RowDataPacket[]>(
    "SELECT id, category, sentence, sentence_ruby, blank, blank_ruby, distractors, translation, jlpt_level FROM sentence_cards ORDER BY id"
  );
  return rows.map((r) => ({
    id: r.id as string,
    category: (r.category as SentenceCategory) ?? "vocab",
    sentence: r.sentence as string,
    sentenceRuby: (r.sentence_ruby as string | null) ?? undefined,
    blank: r.blank as string,
    blankRuby: (r.blank_ruby as string | null) ?? undefined,
    distractors: parseJson<string[]>(r.distractors, []),
    translation: r.translation as string,
    jlptLevel: r.jlpt_level as JLPTLevel,
  }));
}
