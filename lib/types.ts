/**
 * jikari data types
 * Source: DESIGN.md § Component vocabulary + CEO plan accepted scope
 */

import type { Progression } from "./progression";

export type JLPTLevel = 5 | 4 | 3 | 2 | 1;

export interface KanjiCard {
  id: string;
  kanji: string;
  onReadings: string[];
  kunReadings: string[];
  meanings: string[];
  jlptLevel: JLPTLevel;
  /** Korean hanja (usually same char, sometimes traditional variant) */
  koreanHanja: string;
  /** 음 — Korean sound readings */
  koreanSound: string[];
  /** 뜻 — Korean traditional meaning */
  koreanMeaning: string;
  /** 실제 쓰이는 빈도 (lib/word-frequency.ts). DB가 아니라 서버가 얹는다. */
  freq?: number;
}

/**
 * Verb group for conjugation. Non-verbs use 'not_verb' so the pool query can
 * filter on `verb_group IN ('godan','ichidan','irregular')` without nulls.
 * Unset = not yet classified.
 */
export type VerbGroup = "godan" | "ichidan" | "irregular" | "not_verb";

/**
 * Adjective group. Orthogonal to VerbGroup — a VocabCard classified as a verb
 * will have adj_group = 'not_adj' (and vice versa). Unset = not yet classified.
 */
export type AdjGroup = "i_adj" | "na_adj" | "not_adj";

export interface VocabCard {
  id: string;
  word: string;
  reading: string;
  /** English meanings (reference only, shown on card back) */
  meanings: string[];
  /** Korean meanings — primary quiz choice language for Korean speakers */
  koreanMeanings: string[];
  /**
   * Optional word with inline furigana markup: `{漢字|かんじ}` segments.
   * Example: `{食|た}べる`. Falls back to `word + reading` if absent.
   */
  ruby?: string;
  jlptLevel: JLPTLevel;
  /** Verb group for conjugation quiz — undefined until backfilled. */
  verbGroup?: VerbGroup;
  /** Adjective group for adjective-conjugation quiz — undefined until backfilled. */
  adjGroup?: AdjGroup;
  /** 실제 쓰이는 빈도 (Zipf × 10, lib/word-frequency.ts). DB가 아니라 서버가 얹는다. */
  freq?: number;
}

/**
 * Japanese verb conjugation forms supported by the conjugation quiz.
 *
 * Basic 4 (SRS 동사-단위 샘플링):
 *   masu / te / ta / nai
 * Intermediate+advanced 6 (SRS 형-단위 per-form 독립):
 *   potential / volitional / imperative / causative / passive / conditional
 */
export type ConjugationForm =
  | "masu"
  | "te"
  | "ta"
  | "nai"
  | "potential"
  | "volitional"
  | "imperative"
  | "causative"
  | "passive"
  | "conditional";

export const BASIC_FORMS: readonly ConjugationForm[] = [
  "masu",
  "te",
  "ta",
  "nai",
];

const ADVANCED_FORMS: readonly ConjugationForm[] = [
  "potential",
  "volitional",
  "imperative",
  "causative",
  "passive",
  "conditional",
];

export const ALL_CONJUGATION_FORMS: readonly ConjugationForm[] = [
  ...BASIC_FORMS,
  ...ADVANCED_FORMS,
];

/**
 * Japanese adjective conjugation forms supported by the adjective quiz.
 *
 * Common core (both い and な):
 *   negative / past / past_negative / te / conditional / polite_negative
 * Type-specific:
 *   i_adv (〜く)         — i-adj only (adverbial)
 *   na_prenominal (〜な) — na-adj only (noun modifier)
 *   ni_adv (〜に)        — na-adj only (adverbial; parallel to i_adv)
 *   sa_noun (〜さ)       — i-adj only (nominalization: 高い → 高さ)
 *
 * Callers should filter by group — see ADJ_FORMS_FOR.
 */
export type AdjectiveForm =
  | "negative"
  | "past"
  | "past_negative"
  | "te"
  | "i_adv"
  | "na_prenominal"
  | "ni_adv"
  | "conditional"
  | "polite_negative"
  | "sa_noun";

export const COMMON_ADJ_FORMS: readonly AdjectiveForm[] = [
  "negative",
  "past",
  "past_negative",
  "te",
  "conditional",
  "polite_negative",
];

/**
 * Forms applicable to each adjective group. Used by page to filter form
 * sampling — an い-adj never gets na_prenominal, etc.
 *
 * Ordering is pedagogical: 부정 → 과거 → 과거부정 → て → 조건 → 정중부정 →
 * group-specific tail (부사형·연체형). Study-mode table renders in this order.
 */
export const ADJ_FORMS_FOR: Record<
  Exclude<AdjGroup, "not_adj">,
  readonly AdjectiveForm[]
> = {
  // 〜さ 명사형은 い형용사만 — な형용사는 好きさ처럼 어색한 게 섞여서 뺐다.
  i_adj: [...COMMON_ADJ_FORMS, "i_adv", "sa_noun"],
  na_adj: [...COMMON_ADJ_FORMS, "na_prenominal", "ni_adv"],
};

export type SentenceCategory = "vocab" | "particle";

/**
 * Grammar mode cards (문법 모드) — 문형 + 조사 대조.
 * See design: ~/.gstack/projects/jikari/riroan-main-design-20260418-235448.md
 *
 * Data layout: one `grammar_cards` row per card, with a `type` discriminator
 * and JSON payload. Two variants share an id namespace but render differently.
 *
 * Example/quiz strings may carry inline markup (see lib/jp-markup.ts):
 *   {漢字|かんじ}    furigana ruby
 *   [[〜なければ]]   pattern highlight
 */
interface GrammarExample {
  /** Japanese sentence with optional {kanji|kana} ruby markup */
  jp: string;
  /** Korean translation */
  ko: string;
}

export interface GrammarPatternQuiz {
  /** Japanese sentence with a ＿＿＿ blank */
  sentence: string;
  /** Optional ruby-marked version of `sentence` */
  sentenceRuby?: string;
  /** The correct fill-in for the blank (may carry [[...]] highlight markup) */
  correct: string;
  /** 3 semantically-distinct distractors */
  distractors: string[];
  /** Korean translation of the full sentence */
  translation: string;
}

/**
 * 문형 카드 — 一つの grammar pattern + 한국어 구조 매핑 + 예문 3 + 빈칸 퀴즈 3.
 */
export interface GrammarPatternCard {
  id: string;
  type: "pattern";
  /** e.g., "〜なければならない" */
  pattern: string;
  /** Korean structural equivalent, e.g., "〜지 않으면 안 된다 / 〜해야 한다" */
  koreanStructure: string;
  /** One-line Korean meaning for card-front display */
  meaningKo: string;
  /** 3 example sentences (may contain {ruby} and [[highlight]]) */
  examples: GrammarExample[];
  /** 3 blank-fill quizzes */
  quizzes: GrammarPatternQuiz[];
  jlptLevel: JLPTLevel;
}

interface ParticleContrastExample {
  /** Which particle this example illustrates */
  particle: string;
  /** Japanese sentence with optional ruby markup */
  jp: string;
  /** Korean translation */
  ko: string;
}

export interface ParticleContrastQuiz {
  sentence: string;
  sentenceRuby?: string;
  /** The correct particle (one of `particles`) */
  correct: string;
  /**
   * 3 distractors — may be the other particle from the same pair AND two
   * particles borrowed from other pairs (per eng review 2026-04-19 #7:
   * 4지선다 to avoid coin-flip memorization of 2-choice).
   */
  distractors: string[];
  translation: string;
}

/**
 * 조사 대조 카드 — 하나의 particle pair + 한국어 규칙 + 예문 2쌍(각 particle당 2) + 빈칸 퀴즈 3.
 */
export interface ParticleContrastCard {
  id: string;
  type: "particle_contrast";
  /** Exactly two particles being contrasted, e.g., ["は","が"] */
  particles: [string, string];
  /** One-line Korean rule that distinguishes them */
  rule: string;
  /** 4 examples total — 2 per particle */
  examples: ParticleContrastExample[];
  /** 3 blank quizzes */
  quizzes: ParticleContrastQuiz[];
  jlptLevel: JLPTLevel;
}

export type GrammarCard = GrammarPatternCard | ParticleContrastCard;

export interface SentenceCard {
  id: string;
  /** Which pool this card belongs to — default "vocab" (verbs/adjectives blanks). */
  category: SentenceCategory;
  /** Sentence with ＿＿＿ blank — plain text (no markup) */
  sentence: string;
  /**
   * Optional sentence with furigana markup: `{私|わたし}は{水|みず}を＿＿＿。`.
   * Rendered via RubyText. Falls back to `sentence` if absent.
   */
  sentenceRuby?: string;
  /** The correct word that fills the blank (may contain ruby markup) */
  blank: string;
  /** Optional ruby version of the blank — used when rendering filled-back */
  blankRuby?: string;
  /** 3 semantically-distinct distractors (not just grammatically valid) */
  distractors: string[];
  translation: string;
  jlptLevel: JLPTLevel;
}

/**
 * 일상표현(관용구) register — 3 politeness tiers.
 * Migration 0011_expression_cards constrains DB column to this ENUM.
 */
export type Register = "casual" | "polite" | "humble";

/**
 * 일상표현 카드 — 통째 암기형 관용구. Recall(상황→표현)과 Recognition(표현→뜻)
 * 양방향 퀴즈 공유 `LearningState` (recall-first 80/20 선호).
 * Design: ~/.gstack/projects/jikari/riroan-main-design-20260419-220004.md
 */
export interface ExpressionCard {
  id: string;
  /** "퇴근할 때 동료에게" — Recall 프롬프트. */
  situation_ko: string;
  /** "お疲れ様でした" — 통째 암기 대상. */
  expression_jp: string;
  /** Optional furigana markup: `{お疲れ様|おつかれさま}でした`. */
  ruby?: string;
  register: Register;
  /** "수고하셨습니다" — Recognition 정답 + 뒷면 본문. */
  translation_ko: string;
  /** Optional 사용 노트 (존대 대상, 줄임말 팁 등). */
  note_ko?: string;
}

export type CardMode =
  | "kanji"
  | "vocab"
  | "sentence"
  | "conjugation"
  | "adjective"
  | "grammar"
  | "expression"
  // 듣기 전용 — 글자 카드의 박스를 오염시키지 않게 따로 센다. cardId는
  // `word:<vocabId>` · `sent:<sentenceId>` · `dict:<expressionId>` · `pair:<pairId>` · `num:<kind>`.
  | "listening";
export interface LearningState {
  /** Composite key: `${mode}:${cardId}` */
  cardKey: string;
  mode: CardMode;
  cardId: string;
  /** Leitner box: 1 (daily) → 5 (biweekly) */
  box: 1 | 2 | 3 | 4 | 5;
  /** Unix ms when card is next due */
  nextDue: number;
  correctStreak: number;
  /** Unix ms of last review */
  lastReviewed: number;
}

/**
 * Chapter (단원) — groups existing cards across modes for unit-level mastery
 * signal. See ~/.gstack/projects/jikari/riroan-main-design-20260419-214009.md
 *
 * Members reference cards polymorphically across the 5 content modes
 * (kanji/vocab/sentence/grammar — conjugation/adjective derive from vocab).
 * Chapter membership lives in DB tables (0009_chapters, 0010_chapter_members)
 * sourced from data/chapters.config.ts at seed time.
 */
export interface Chapter {
  id: string;
  name: string;
  /** Optional 2-3 line intro (NULL until v1 hand-write pass) */
  intro: string | null;
  sortOrder: number;
}

/** Polymorphic card reference. mode + cardId uniquely identifies a card. */
export interface ChapterMember {
  chapterId: string;
  mode: CardMode;
  cardId: string;
}

/** Daily heatmap data — key is YYYY-MM-DD (browser local timezone) */
export type HeatmapData = Record<string, number>;

/**
 * Cumulative per-page quiz tallies (lifetime, not session).
 * Key is a page identifier — kept separate from CardMode because pages and SRS
 * modes don't always align (e.g., particle page logs reviews under 'sentence').
 */
export type QuizStatKey =
  | "kanji"
  | "vocab"
  | "sentence"
  | "particle"
  | "grammar"
  | "conjugation"
  | "adjective"
  | "expression"
  | "listening";

export interface QuizStat {
  correct: number;
  wrong: number;
}

/** Root persisted state — bump schemaVersion on breaking change */
export interface PersistedState {
  schemaVersion: number;
  learningStates: Record<string, LearningState>;
  heatmap: HeatmapData;
  /** Unix ms of last activity, for streak calc */
  lastActiveAt: number;
  /** Consecutive days of activity */
  currentStreak: number;
  /** Lifetime ◯/✕ tallies per page */
  quizStats: Record<string, QuizStat>;
  /**
   * Adaptive-difficulty rating per CardMode (Elo-style, see lib/rating.ts).
   * Absent key = never answered in that mode; treat as INITIAL_RATING.
   */
  ratings: Record<string, number>;
  /**
   * 포인트·급단·보상 (lib/progression.ts). Optional: 옛 클라이언트·백업엔 없고,
   * 없으면 서버는 기존 값을 건드리지 않는다.
   */
  progression?: Progression;
  /** User settings */
  settings: {
    /** "system" follows OS prefers-color-scheme; "light"/"dark" override. */
    theme: "light" | "dark" | "system";
    /** Show furigana over kanji — beginners on, advanced off */
    showFurigana: boolean;
    /**
     * Leitner box at which the quiz switches from 4-choice to typing.
     * 2 = aggressive (starts typing early), 5 = conservative, 0 = off (always 4-choice).
     * Default 4 — box 4 is active recall territory.
     */
    typingThresholdBox: 0 | 2 | 3 | 4 | 5;
    /** Reviews per day that fill the home progress line (10/20/30/50/100). */
    dailyGoal: 10 | 20 | 30 | 50 | 100;
  };
}

export const SCHEMA_VERSION = 7;

export const DEFAULT_SETTINGS: PersistedState["settings"] = {
  theme: "system",
  showFurigana: true,
  typingThresholdBox: 4,
  dailyGoal: 20,
};

export type AnyMissCard = KanjiCard | VocabCard | SentenceCard | GrammarCard | ExpressionCard;
