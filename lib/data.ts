import type {
  ExpressionCard,
  GrammarCard,
  GrammarPatternQuiz,
  KanjiCard,
  ParticleContrastQuiz,
  SentenceCard,
  VocabCard,
} from "./types";
import type { AdjectiveForm, AdjGroup, ConjugationForm, VerbGroup } from "./types";
import { conjugate, conjugateAll, FORM_LABELS_KO } from "./conjugation";
import { ADJ_FORM_LABELS_KO, conjugateAdj, conjugateAdjAll } from "./adjective";
import { useCardsStore } from "./cards-store";
import { seededShuffle } from "./prng";
import { partsOf } from "./kanji-parts";
import { meaningKeys } from "./ko-meaning";
import { normalizeKorean } from "./normalize";
import { dictionaryFormOf, inflectionsOf } from "./inflect";
import { falseFriendOf } from "./false-friends";
import { isPhrase } from "./phrase";
import { pairedSurface, verbPairsOf } from "./verb-pairs";
import { parseMarkup, stripMarkup } from "./jp-markup";
import { inflectedRuby } from "./inflected-ruby";
import { baseWordOf } from "./base-word";
import { counterReading } from "./counter-reading";
import { areInterchangeable } from "./expression-interchangeable";
import { confusableFor } from "./confusables";

export type QuizDirection = "recall" | "recognition";
/** 단어 퀴즈 전용: 한자만 보고 가나 읽기를 고르는 형식이 하나 더 있다. */
export type VocabDirection = QuizDirection | "reading";

function cards() {
  return useCardsStore.getState();
}

export function getKanji(id: string): KanjiCard | undefined {
  return cards().kanjiById.get(id);
}

export function getVocab(id: string): VocabCard | undefined {
  return cards().vocabById.get(id);
}

export function getSentence(id: string): SentenceCard | undefined {
  return cards().sentenceById.get(id);
}

export function getGrammar(id: string): GrammarCard | undefined {
  return cards().grammarById.get(id);
}

export function getExpression(id: string): ExpressionCard | undefined {
  return cards().expressionById.get(id);
}

/**
 * Look up ruby markup for a word. Tries:
 *   1. Exact match on word (食べる → "{食|た}べる")
 *   2. Conjugation match — trim common Japanese verb suffixes and retry
 *      (飲んだ → 飲む → "{飲|の}む")
 *   3. Fall back to the word as-is (no ruby).
 */
function wordToRuby(word: string): string {
  // 단어 카드에 없는 선지는 시드에 후리가나를 직접 적어 둔다 ("{満月|まんげつ}")
  if (word.includes("{")) return word;
  const byWord = cards().vocabByWord;

  const direct = byWord.get(word);
  if (direct?.ruby) return direct.ruby;
  if (direct) return word;

  // 三冊 · 九百円 · 七時半
  const counted = counterReading(word);
  if (counted) return `{${word}|${counted}}`;

  // 활용형 (止めます, 開いて), 어간만 남은 꼴 (切り, 泳が), 명사 + 가나 (辞書のため) — 원형 카드의 한자 루비를 쓴다
  const base = baseWordOf(word, cards().vocab, byWord);
  if (base?.tail !== undefined) {
    if (base.card.ruby?.includes("{")) return base.card.ruby + base.tail;
  } else if (base) {
    const ruby = inflectedRuby(base.card, word);
    if (ruby) return ruby;
  }

  const conjugations: Array<[RegExp, string]> = [
    [/んだ$/, "む"],
    [/いた$/, "く"],
    [/った$/, "る"],
    [/ました$/, "る"],
    [/って$/, "る"],
    [/て$/, "る"],
    [/た$/, "る"],
  ];
  for (const [suffixPattern, replacement] of conjugations) {
    if (!suffixPattern.test(word)) continue;
    const dictForm = word.replace(suffixPattern, replacement);
    const candidate = byWord.get(dictForm);
    if (candidate?.ruby) {
      const dictSuffix = replacement;
      const conjSuffix = word.slice(dictForm.length - dictSuffix.length);
      return candidate.ruby.slice(0, candidate.ruby.length - dictSuffix.length) + conjSuffix;
    }
  }

  for (const [suffixPattern, replacement] of [
    [/った$/, "う"],
    [/って$/, "う"],
  ] as const) {
    if (!suffixPattern.test(word)) continue;
    const dictForm = word.replace(suffixPattern, replacement);
    const candidate = byWord.get(dictForm);
    if (candidate?.ruby) {
      const conjSuffix = word.slice(dictForm.length - replacement.length);
      return (
        candidate.ruby.slice(0, candidate.ruby.length - replacement.length) + conjSuffix
      );
    }
  }

  return word;
}

// ─────────────────────────────────────────────────────────────
// Distractor scoring
//
// 균등 랜덤 풀은 길이나 품사만 보고 배제되는 선지를 뽑는다. 아래 점수로
// 정답과 닮은 후보에 가중치를 주되 하드 필터는 쓰지 않는다 — 얇은 버킷
// (1모라 음독, い형용사 훈독 39개)에서 풀이 말라 선지가 4개 미만이 된다.
// ─────────────────────────────────────────────────────────────

const SMALL_KANA = /[ぁぃぅぇぉゃゅょゎ]/g;

/** 모라 수. 拗音은 앞 가나와 묶어 한 모라로 센다 — きょう=2, こう=2. */
export function moraCount(kana: string): number {
  return kana.length - (kana.match(SMALL_KANA)?.length ?? 0);
}

/**
 * 가나 편집거리. 한국어 화자의 실제 오답축이 전부 거리 1로 잡힌다:
 * 장음(こう/こく), 탁음(はい/ばい), 촉음(かく/がく), 요음(しょ/しょう).
 */
export function kanaDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        prev[j] + 1,
        row[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = row;
  }
  return prev[b.length];
}

/**
 * 훈독 어미 버킷 — 전체형(なく / はしる / わるい)으로 저장하기 때문에 가능하다.
 *
 * 언어학적으로 정확할 필요는 없다. 정답과 후보를 같은 규칙에 통과시키므로
 * 일관되기만 하면 버킷으로 기능한다 (夜=よる가 "동사"로 분류돼도 무해 —
 * 그 선지들도 같이 る로 끝난다).
 */
export function readingShape(reading: string): "v" | "i" | "n" {
  if (/[うくぐすつぬぶむる]$/.test(reading)) return "v";
  if (/い$/.test(reading)) return "i";
  return "n";
}

function kanjiReadingScore(
  correct: string,
  questionType: "on" | "kun",
): (candidate: string) => number {
  const mora = moraCount(correct);
  const shape = readingShape(correct);
  return (candidate) => {
    let score = 0;
    if (moraCount(candidate) === mora) score += 3;
    if (kanaDistance(candidate, correct) <= 1) score += 2;
    if (candidate[0] === correct[0]) score += 1;
    // 음독은 품사 개념이 없다 — 훈독에만 적용.
    if (questionType === "kun" && readingShape(candidate) === shape) score += 3;
    return score;
  };
}

/** 単語 recall 방향의 품사 버킷. 추측이 아니라 백필된 컬럼을 쓴다. */
function vocabPos(card: VocabCard): string {
  if (card.verbGroup && card.verbGroup !== "not_verb") return card.verbGroup;
  if (card.adjGroup && card.adjGroup !== "not_adj") return card.adjGroup;
  return "other";
}

/**
 * 문자열 모양이 얼마나 닮았나 (0–3). 품사/register 점수 위에 얹는 보조 점수다.
 * 정답만 유난히 길거나 짧고, 정답만 "~하다"로 끝나면 뜻을 몰라도 모양으로
 * 답이 갈린다. 길이가 비슷하면 +2(가깝게)/+1(조금 멀게), 끝 글자가 같으면 +1.
 * 하드 필터가 아니라서 점수가 같은 후보들 사이의 동점 해소로만 작동한다.
 */
export function shapeScore(correct: string, candidate: string): number {
  const d = Math.abs(correct.length - candidate.length);
  let score = 0;
  if (d <= Math.max(1, Math.round(correct.length * 0.15))) score += 2;
  else if (d <= Math.max(3, Math.round(correct.length * 0.3))) score += 1;
  if (correct.at(-1) === candidate.at(-1)) score += 1;
  return score;
}

/** 일본어 단어 모양: 한자 유무가 같으면 +1 (가나만인 정답에 한자 선지만 섞이는 것 방지). */
function hasKanji(text: string): boolean {
  return /\p{Script=Han}/u.test(text);
}

/**
 * 철자가 겹치는 정도 (0–2). 한자를 공유하거나(会社/会議) 첫·끝 글자가 같으면
 * 눈으로 헷갈리는 오답이다. 철자가 닮은 오답은 단순 무작위보다 학습 효과가
 * 있다는 보고가 있다 (유사 철자 선지: EDM 2025, Susanti 2018의 철자 유사도 순위).
 */
function orthographicScore(a: string, b: string): number {
  const kanjiA = new Set([...a].filter((c) => /\p{Script=Han}/u.test(c)));
  const sharesKanji = [...b].some((c) => kanjiA.has(c));
  let score = sharesKanji ? 1 : 0;
  if (a[0] === b[0] || a.at(-1) === b.at(-1)) score += 1;
  return score;
}

/**
 * 전에 이 카드에서 고른 오답(lib/confusion.ts)은 후보에 있으면 최대 2개까지 선지에
 * 확정으로 넣는다. 점수에 가산하면 4배 창의 무작위 추첨에 밀려 다시 안 나올 수 있다.
 * 정답은 호출 쪽이 이미 후보에서 뺀 상태여야 한다.
 */
function takePreferred<T>(
  prefer: readonly T[],
  candidates: readonly T[],
): { forced: T[]; rest: T[] } {
  const set = new Set(candidates);
  const forced = [...new Set(prefer)].filter((p) => set.has(p)).slice(0, 2);
  const taken = new Set(forced);
  return { forced, rest: candidates.filter((c) => !taken.has(c)) };
}

/** 난이도(JLPT 레벨)가 한 단계 안이면 +1. 빈도·난이도 유사도 순위의 근사. */
function levelScore(a: VocabCard, b: VocabCard): number {
  return Math.abs(a.jlptLevel - b.jlptLevel) <= 1 ? 1 : 0;
}

/** 같은 품사 버킷 후보에 가중치를 준 선지 3개. 양방향 単語 퀴즈 공용. */
function samePosDistractors(
  byLabel: Map<string, VocabCard>,
  pos: string,
  phrase: boolean,
  seed: number,
  shape: (label: string, card: VocabCard) => number,
  windowMult?: number,
  prefer: readonly string[] = [],
): string[] {
  const { forced, rest } = takePreferred(prefer, [...byLabel.keys()]);
  return [
    ...forced,
    ...sampleScored(
      rest,
      3 - forced.length,
      seed,
      (label) => (vocabPos(byLabel.get(label)!) === pos ? 3 : 0) + (isPhrase(byLabel.get(label)!.word) === phrase ? 3 : 0) + shape(label, byLabel.get(label)!),
      windowMult,
    ),
  ];
}

export function generateKanjiChoices(
  card: KanjiCard,
  questionType: "on" | "kun",
  seed: number = Math.random(),
  expected?: number,
  prefer: readonly string[] = [],
): { correct: string; choices: string[] } {
  const correctReadings = questionType === "on" ? card.onReadings : card.kunReadings;
  if (correctReadings.length === 0) {
    const fallback = questionType === "on" ? card.kunReadings : card.onReadings;
    if (fallback.length === 0) {
      return { correct: "?", choices: ["?", "?", "?", "?"] };
    }
    return generateKanjiChoices(card, questionType === "on" ? "kun" : "on", seed, expected, prefer);
  }
  const correct = correctReadings[0];

  const all = cards().kanji;
  // 이 한자의 판독은 음/훈 양쪽 다 배제한다. 음독 문제에 이 한자의 훈독이
  // 오답으로 뜨면 "틀렸다"고 말하기 어렵다.
  const ownReadings = new Set([...card.onReadings, ...card.kunReadings]);
  const pool: string[] = [];
  for (const other of all) {
    if (other.id === card.id) continue;
    const otherReadings = questionType === "on" ? other.onReadings : other.kunReadings;
    for (const r of otherReadings) {
      if (r && !ownReadings.has(r)) {
        pool.push(r);
      }
    }
  }

  const readingScore = kanjiReadingScore(correct, questionType);
  const { forced, rest } = takePreferred(
    prefer,
    [...new Set(pool)].filter((r) => r !== correct),
  );
  const distractors = pickOffCenter(correct, (attempt) => [
    ...forced,
    ...sampleScored(
      rest,
      3 - forced.length,
      seed + attempt * 101,
      readingScore,
      windowForExpected(expected),
    ),
  ]);
  const choices = shuffle([correct, ...distractors], seed + 1);
  return { correct, choices };
}

/**
 * 읽기 → 한자 4지선다 (익숙한 한자 카드용 반대 방향). 앞면은 가나 읽기뿐이라 한국어 힌트가 없다.
 * 같은 읽기를 가진 다른 한자는 오답에서 뺀다 (きん이면 近·勤도 정답이 되므로).
 * 오답은 같은 JLPT 레벨, 읽기가 비슷한(모라 수·편집거리) 한자를 우선한다.
 */
export function generateKanjiFromReadingChoices(
  card: KanjiCard,
  reading: string,
  seed: number = Math.random(),
): { correct: string; choices: string[] } {
  const correct = card.kanji;
  const pool = cards().kanji.filter(
    (k) => k.id !== card.id && !k.onReadings.includes(reading) && !k.kunReadings.includes(reading),
  );
  const byKanji = new Map(pool.map((k) => [k.kanji, k]));
  const mora = moraCount(reading);
  const myParts = new Set(partsOf(card.kanji));
  // 부품을 공유하는 한자가 있으면 한 자는 반드시 넣는다 (생김새로 헷갈리는 쌍을 구별하게).
  const lookalikes = [...byKanji.keys()].filter((ch) => partsOf(ch).some((p) => myParts.has(p)));
  const forced = lookalikes.length ? [seededShuffle(lookalikes, seed + 3)[0]] : [];
  const rest = [...byKanji.keys()].filter((ch) => !forced.includes(ch));
  const distractors = [...forced, ...sampleScored(rest, 3 - forced.length, seed, (ch) => {
    const k = byKanji.get(ch)!;
    const rs = [...k.onReadings, ...k.kunReadings];
    let score = k.jlptLevel === card.jlptLevel ? 2 : 0;
    if (rs.some((r) => moraCount(r) === mora)) score += 1;
    if (rs.some((r) => kanaDistance(r, reading) <= 1)) score += 2;
    // 생김새가 비슷한(부품을 공유하는) 한자 — 語·話·読처럼 눈으로 헷갈리는 쌍
    if (partsOf(ch).some((p) => myParts.has(p))) score += 3;
    return score;
  })];
  return { correct, choices: shuffle([correct, ...distractors], seed + 1) };
}

/**
 * 부품 → 한자 4지선다: 「言 + 吾」를 보고 語를 고른다. 오답은 부품을 공유하는 한자
 * (생김새로 헷갈리는 무리)를 우선하고, 모자라면 같은 JLPT 레벨에서 채운다.
 * 부품이 없는 한자는 null (호출 쪽이 다른 형식을 쓴다).
 */
export function generateKanjiFromPartsChoices(
  card: KanjiCard,
  seed: number = Math.random(),
): { correct: string; choices: string[] } | null {
  const mine = partsOf(card.kanji);
  if (mine.length === 0) return null;
  const pool = cards().kanji.filter((k) => k.id !== card.id && k.kanji !== card.kanji);
  const mineSet = new Set(mine);
  const kin = pool.filter((k) => partsOf(k.kanji).some((p) => mineSet.has(p))).map((k) => k.kanji);
  const picked = seededShuffle(kin, seed).slice(0, 3);
  if (picked.length < 3) {
    const rest = pool.filter((k) => !picked.includes(k.kanji)).map((k) => k.kanji);
    picked.push(
      ...sampleScored(rest, 3 - picked.length, seed + 5, (ch) =>
        pool.find((k) => k.kanji === ch)?.jlptLevel === card.jlptLevel ? 1 : 0,
      ),
    );
  }
  return { correct: card.kanji, choices: shuffle([card.kanji, ...picked], seed + 1) };
}

/**
 * 선지가 전부 정답의 이웃(편집거리 1)이면 정답이 별 모양의 한가운데에 놓인다:
 * がく [かく, がい, はく] — "나머지와 가장 닮은 것"만 골라도 판독 없이 맞힌다
 * (시드 기준 기대 정답률 57%, 우연 25%). 몇 번 다시 뽑아서 정답이 유일한
 * 중심이 아닌 조합을 쓴다. 끝내 못 찾으면 그중 가장 덜 드러나는 조합.
 */
const OFF_CENTER_ATTEMPTS = 8;

function pickOffCenter(
  correct: string,
  draw: (attempt: number) => string[],
): string[] {
  let best: string[] = [];
  let bestTell = Infinity;
  for (let attempt = 0; attempt < OFF_CENTER_ATTEMPTS; attempt++) {
    const distractors = draw(attempt);
    const tell = centerTell(correct, distractors);
    if (tell < bestTell) {
      best = distractors;
      bestTell = tell;
    }
    if (tell === 0) break;
  }
  return best;
}

/**
 * "거리 합이 가장 작은 선지를 고른다" 전략이 정답을 맞힐 확률.
 * 정답이 유일한 중심이면 1, 다른 선지와 공동 중심이면 1/공동 수, 아니면 0.
 */
export function centerTell(correct: string, distractors: string[]): number {
  const choices = [correct, ...distractors];
  const sums = choices.map((c) =>
    choices.reduce((acc, other) => acc + kanaDistance(c, other), 0),
  );
  const min = Math.min(...sums);
  if (sums[0] !== min) return 0;
  return 1 / sums.filter((s) => s === min).length;
}

/** 영어 뜻의 비교용 키: 소문자, 괄호 설명 제거, 너무 짧은 것은 제외. */
function englishKeys(card: VocabCard): string[] {
  return (card.meanings ?? [])
    .map((m) =>
      m
        .toLowerCase()
        .replace(/\([^)]*\)/g, "")
        .trim()
        .replace(/^(to\s+)?(be\s+)?/, ""),
    )
    .filter((m) => m.length >= 3);
}

const keysOfCard = new WeakMap<VocabCard, string[]>();
const koreanKeys = (card: VocabCard): string[] => {
  let k = keysOfCard.get(card);
  if (!k) keysOfCard.set(card, (k = meaningKeys(card.koreanMeanings)));
  return k;
};

/** 읽기 문제가 성립하는 단어: 한자가 있고 읽기가 표기와 다르다. */
export function canAskReading(card: VocabCard): boolean {
  return hasKanji(card.word) && card.reading !== card.word;
}

/**
 * 한자 단어 → 가나 읽기 4지선다. 오답은 다른 한자 단어의 읽기 중 모라 수·
 * 편집거리·첫 글자가 닮은 것 (한자 읽기 선지와 같은 점수). 같은 표기를 공유하는
 * 단어(동음이의)의 읽기는 정답이 둘이 될 수 있어 뺀다.
 */
export function generateVocabReadingChoices(
  card: VocabCard,
  seed: number = Math.random(),
  expected?: number,
): { correct: string; choices: string[] } {
  const correct = card.reading;
  const sameWord = new Set(
    cards().vocab.filter((v) => v.word === card.word).map((v) => v.reading),
  );
  const pool = cards()
    .vocab.filter((v) => v.id !== card.id && canAskReading(v) && !sameWord.has(v.reading))
    .map((v) => v.reading);
  const score = kanjiReadingScore(correct, "kun");
  const distractors = pickOffCenter(correct, (attempt) =>
    sampleScored(pool, 3, seed + attempt * 101, score, windowForExpected(expected)),
  );
  return { correct, choices: shuffle([correct, ...distractors], seed + 1) };
}

/**
 * 4-choice builder for 単語.
 *   recognition → question = JP word, choices = 한국어 뜻
 *   recall      → question = 한국어 뜻, choices = JP word (ruby 있으면 ruby 문자열)
 */
export function generateVocabChoices(
  card: VocabCard,
  direction: QuizDirection,
  seed: number = Math.random(),
  expected?: number,
  prefer: readonly string[] = [],
): { correct: string; choices: string[] } {
  const all = cards().vocab;
  // 뜻을 하나라도 공유하는 카드는 후보에서 뺀다. "알다"를 묻는데 分かる와
  // 知る가 함께 뜨면 정답이 둘이 된다.
  const meanings = new Set(card.koreanMeanings);
  const near = new Set(koreanKeys(card));
  // 한국어 표기가 달라도 영어 뜻이 겹치면 유의어다 ("알다"/"이해하다" 대신
  // understand/know처럼). 한국어 필터가 못 잡는 쌍을 영어 뜻으로 한 번 더 거른다.
  const english = new Set(englishKeys(card));
  // 자·타동사 짝(止まる ↔ 止める)은 한국어 뜻이 달라(멈추다/세우다) 오답이 되지만 가장 헷갈린다 —
  // 영어 뜻(stop)이 겹쳐도 남기고, 하나는 꼭 넣는다
  const partners = verbPairsOf(card, all);
  const partnerIds = new Set(partners.map((v) => v.id));
  // 읽기가 같은 말(鼻·花 はな)은 뜻 고르기에서 뺀다 — 듣기에선 소리만 들으니 "코"와 "꽃"이 둘 다
  // 정답이다. 뜻을 보고 단어를 고를 때(recall)는 반대로 가장 좋은 오답이다 — 덥다를 보고
  // 暑い·熱い·厚い 중 한자로 골라야 한다. 뜻이 겹치거나(울다: 泣く·鳴く) 한쪽 뜻이 다른 쪽에
  // 들어 있으면(빠르다 ⊂ 속도가 빠르다) 둘 다 맞으니 뺀다.
  const sameSound = (v: VocabCard) =>
    direction === "recall" &&
    hasKanji(v.word) &&
    hasKanji(card.word) &&
    v.word !== card.word &&
    !v.koreanMeanings.some((m) => card.koreanMeanings.some((c) => c.includes(m) || m.includes(c)));
  // 헷갈리는 단어 쌍(借りる ↔ 貸す, 上手 ↔ 得意)도 짝처럼 남기고 하나는 꼭 넣는다 — 한국어 뜻이
  // 겹치거나 한쪽이 다른 쪽에 들어 있으면(생각하다 / 곰곰이 생각하다) 둘 다 맞으니 뺀다.
  const nuance = confusableFor("vocab", card.word)?.other.ref;
  const nuanceOk = (v: VocabCard) =>
    v.word === nuance &&
    !v.koreanMeanings.some((m) => card.koreanMeanings.some((c) => c.includes(m) || m.includes(c)));
  const others = all.filter(
    (v) =>
      v.id !== card.id &&
      (v.reading !== card.reading || sameSound(v)) &&
      !v.koreanMeanings.some((m) => meanings.has(m)) &&
      (partnerIds.has(v.id) || nuanceOk(v) || !koreanKeys(v).some((k) => near.has(k))) &&
      (partnerIds.has(v.id) || sameSound(v) || nuanceOk(v) || !englishKeys(v).some((k) => english.has(k))),
  );
  const nuancePartners = others.filter(nuanceOk);

  if (direction === "recall") {
    const homophones = others.filter((v) => v.reading === card.reading && vocabPos(v) === vocabPos(card));
    prefer = [
      ...prefer,
      ...partners.map((v) => v.ruby ?? v.word),
      ...nuancePartners.map((v) => v.ruby ?? v.word),
      ...homophones.map((v) => v.ruby ?? v.word),
    ];
    const correct = card.ruby ?? card.word;
    // 표시 문자열 → 카드. 점수는 카드(품사)로 매기고 선지는 문자열로 낸다.
    const byLabel = new Map<string, VocabCard>();
    for (const v of others) {
      const label = v.ruby ?? v.word;
      if (label !== correct && !byLabel.has(label)) byLabel.set(label, v);
    }
    // 가나로 보여 준 오답(아래)을 골랐던 기록도 그 단어로 되돌려 다시 올린다
    const byReading = new Map([...byLabel].map(([label, v]) => [v.reading, label]));
    prefer = prefer.map((p) => (byLabel.has(p) ? p : (byReading.get(p) ?? p)));
    const distractors = samePosDistractors(
      byLabel,
      vocabPos(card),
      isPhrase(card.word),
      seed,
      (label, other) =>
        Math.min(2, shapeScore(card.word, other.word)) +
        (hasKanji(card.word) === hasKanji(other.word) ? 1 : 0) +
        orthographicScore(card.word, other.word) +
        levelScore(card, other),
      windowForExpected(expected),
      prefer,
    );
    // 가나만인 정답(なくす) 옆에 한자 오답(貸す·出す)만 서면 모양으로 고른다 — 오답도 가나로 (문장 빈칸과 같은 규칙)
    const shown = hasKanji(card.word)
      ? distractors
      : distractors.map((label) => {
          const v = byLabel.get(label);
          return v && hasKanji(v.word) ? v.reading : label;
        });
    return { correct, choices: shuffle([correct, ...shown], seed + 1) };
  }

  prefer = [...prefer, ...partners.map((v) => v.koreanMeanings[0]), ...nuancePartners.map((v) => v.koreanMeanings[0])];
  // 뜻 선지도 같은 품사에서 뽑는다. 무작위로 뽑으면 "저것 / 닫다 / 끝나다 /
  // 책"처럼 뜻을 몰라도 품사만 보고 3개가 지워진다.
  const correct = card.koreanMeanings[0];
  const byMeaning = new Map<string, VocabCard>();
  for (const other of others) {
    for (const m of other.koreanMeanings) {
      if (!card.koreanMeanings.includes(m) && !byMeaning.has(m)) byMeaning.set(m, other);
    }
  }
  // 한자음대로 읽은 뜻(工夫 → 공부)은 한국 사람에게 가장 그럴듯한 오답이다
  const trap = falseFriendOf(card.word)?.ko;
  if (trap && !meanings.has(trap)) {
    byMeaning.set(trap, card);
    prefer = [trap, ...prefer];
  }
  const distractors = samePosDistractors(
    byMeaning,
    vocabPos(card),
    isPhrase(card.word),
    seed,
    (label, other) => shapeScore(correct, label) + levelScore(card, other),
    windowForExpected(expected),
    prefer,
  );
  return { correct, choices: shuffle([correct, ...distractors], seed + 1) };
}

/**
 * Shared 4-choice builder. Shuffles `[correct, ...distractors]` with a
 * stable seed and returns the same `{ correct, choices }` shape every
 * quiz-flavored mode uses.
 */
export function generateChoices(
  correct: string,
  distractors: string[],
  seed: number = Math.random(),
): { correct: string; choices: string[] } {
  // 방어선: 시드 테스트가 걸러 주지만, 정답과 같거나 서로 같은 오답이 새어
  // 들어오면 화면에 같은 선지가 두 번 뜨고 정답이 둘로 보인다.
  const unique = [...new Set(distractors)].filter((d) => d !== correct);
  return { correct, choices: shuffle([correct, ...unique], seed) };
}

export function generateSentenceChoices(
  card: SentenceCard,
  seed: number = Math.random()
): { correct: string; choices: string[] } {
  const correct = card.blankRuby ?? wordToRuby(card.blank);
  const distractorsRuby = card.distractors.map(wordToRuby);
  // 빈칸이 자·타동사 짝의 한쪽이면 다른 쪽(같은 꼴)을 오답 하나로 — 止まった vs 止めた를 문맥으로 가른다.
  if (card.category !== "particle") {
    const { vocab, vocabByWord } = cards();
    const pair = pairedSurface(card.blank, vocab, vocabByWord, dictionaryFormOf, inflectionsOf);
    if (pair && pair.surface !== card.blank && !card.distractors.includes(pair.surface)) {
      distractorsRuby[0] = pair.ruby;
    }
  }
  // 정답이 가나로만 쓰였는데 오답만 한자면 (いい · 長い · 細い · 高い) 표기만 보고 고른다 — 오답도 읽기로
  if (!/[一-鿿]/.test(correct)) {
    return generateChoices(correct, distractorsRuby.map((r) => r.replace(/\{[^|}]+\|([^}]*)\}/g, "$1")), seed);
  }
  return generateChoices(correct, distractorsRuby, seed);
}

/**
 * Deterministic 32-bit-ish hash of (id, epoch) for direction toggling.
 * Used only for display/UX branching — not cryptographic.
 */
export function hashSeed(id: string, epoch: number): number {
  let h = 2166136261 ^ epoch;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Direction toggle for 일상표현 퀴즈 — recall-first 80/20 (post /plan-eng-review).
 *   box ≤ 1 → `recognition` (warm-up for new cards, 진입 장벽 완화)
 *   box ≥ 2 → 80% recall / 20% recognition, hash-stable within an epoch
 *
 * This subject's unique value is 상황 → 표현 recall. 50/50 would halve that.
 */
export function chooseDirection(
  box: 1 | 2 | 3 | 4 | 5,
  id: string,
  epoch: number,
): QuizDirection {
  if (box <= 1) return "recognition";
  return hashSeed(id, epoch) % 10 < 8 ? "recall" : "recognition";
}

/**
 * 한자 단어는 box 2부터 약 1/5을 읽기 문제로 낸다 (뜻·표기 문제와 번갈아).
 * 나머지는 기존 recall-first 규칙 그대로.
 */
export function pickVocabDirection(
  card: VocabCard,
  box: 1 | 2 | 3 | 4 | 5,
  epoch: number,
): VocabDirection {
  if (box >= 2 && canAskReading(card) && hashSeed(card.id, epoch + 31) % 5 === 0) return "reading";
  return chooseDirection(box, card.id, epoch);
}

/**
 * 4-choice builder for 일상표현.
 *   recall      → question = situation_ko, choices = expression_jp (ruby 포함)
 *   recognition → question = expression_jp, choices = translation_ko (한국어)
 *
 * 선지는 같은 register(말투) 카드에 가중치를 준다. 무작위로 뽑으면 존댓말
 * 정답에 반말 선지만 섞여 뜻을 몰라도 말투로 답이 갈린다. 하드 필터가 아니라
 * 점수라서 한 register가 얇아도 선지가 굶지 않는다 (sampleScored 참고).
 */
export function generateExpressionChoices(
  card: ExpressionCard,
  direction: QuizDirection,
  seed: number = Math.random(),
  expected?: number,
): { correct: string; choices: string[] } {
  // 여러 상황에서 같은 표현이나 같은 뜻을 쓸 수 있다. 그런 카드를 오답으로
  // 내면 정답이 둘이 된다. Ruby 표기가 달라도 원문이 같으면 같은 표현이다.
  const others = cards().expressions.filter((e) =>
    e.id !== card.id &&
    e.expression_jp !== card.expression_jp &&
    !areInterchangeable(card.id, e.id) &&
    normalizeKorean(e.translation_ko) !== normalizeKorean(card.translation_ko),
  );
  const recall = direction === "recall";
  const correct = recall ? (card.ruby ?? card.expression_jp) : card.translation_ko;

  // 표시 문자열 → 카드. 점수는 카드(register)로 매기고 선지는 문자열로 낸다.
  const byLabel = new Map<string, ExpressionCard>();
  for (const e of others) {
    const label = recall ? (e.ruby ?? e.expression_jp) : e.translation_ko;
    if (label !== correct && !byLabel.has(label)) byLabel.set(label, e);
  }
  // 길이·한자 유무는 루비 표기({願|ねが})가 아니라 보이는 글자로 잰다. 한자 없는 표현 옆에
  // 한자 표현만 서면(혹은 그 반대) 읽지 않고 모양으로 고른다.
  const shown = (s: string) => (recall ? stripMarkup(parseMarkup(s)) : s);
  const correctShown = shown(correct);
  const distractors = sampleScored(
    [...byLabel.keys()],
    3,
    seed,
    (label) =>
      (byLabel.get(label)!.register === card.register ? 3 : 0) +
      shapeScore(correctShown, shown(label)) +
      (recall && hasKanji(correctShown) === hasKanji(shown(label)) ? 2 : 0),
    windowForExpected(expected),
  );
  return { correct, choices: shuffle([correct, ...distractors], seed + 1) };
}

/**
 * Grammar quiz 4-choice — both pattern and particle_contrast quiz shapes
 * already carry `correct` + `distractors: string[]`, so this is a thin
 * wrapper over `generateChoices`. Exported as a named function so grammar
 * callsites don't poke the generic helper directly.
 */
export function generateGrammarQuizChoices(
  quiz: GrammarPatternQuiz | ParticleContrastQuiz,
  seed: number = Math.random()
): { correct: string; choices: string[] } {
  return generateChoices(quiz.correct, quiz.distractors, seed);
}

// ─────────────────────────────────────────────────────────────
// Pure helpers (seed-based for test stability)
// ─────────────────────────────────────────────────────────────

const DEFAULT_WINDOW = 4;

/**
 * 이 카드를 맞힐 것으로 기대되는 확률(lib/rating.ts expectedScore)에 따른 창 배수.
 * 잘 아는 카드(기대 정답률 높음)는 상위 점수 후보만 써서 오답을 닮게 하고,
 * 어려운 카드는 창을 넓혀 덜 닮은 오답도 섞는다 — 못 맞히는 카드에 가장
 * 헷갈리는 선지까지 얹으면 좌절만 쌓인다. 값을 안 주면 기본 창.
 */
export function windowForExpected(expected?: number): number {
  if (expected === undefined) return DEFAULT_WINDOW;
  if (expected >= 0.85) return 1.5;
  if (expected >= 0.7) return 2.5;
  if (expected >= 0.5) return DEFAULT_WINDOW;
  return 6;
}

/**
 * 듣기 문장 퀴즈의 번역 오답. 덱의 다른 문장 번역 중 길이·끝 글자가 정답과
 * 닮은 것을 우선한다 (무작위면 길이만 보고도 지워진다).
 */
export function pickTranslationDistractors(
  correct: string,
  others: string[],
  seed: number,
  n = 3,
): string[] {
  return sampleScored(
    others.filter((t) => t !== correct),
    n,
    seed,
    (t) => shapeScore(correct, t),
  );
}

/**
 * 점수 상위권에서 n개를 시드로 뽑는다.
 *
 * 상위 n개를 그대로 쓰지 않고 4배 창(window)을 두는 이유: 에폭이 바뀌어도
 * 같은 선지 3개만 반복되면 판독이 아니라 선지 배열을 외우게 된다.
 * 풀이 n 이하로 얇으면 점수를 무시하고 있는 걸 다 준다 — 하드 필터와 달리
 * 선지 개수가 모자랄 일이 없다.
 */
function sampleScored<T>(
  pool: T[],
  n: number,
  seed: number,
  score: (candidate: T) => number,
  windowMult: number = DEFAULT_WINDOW,
): T[] {
  const uniquePool = Array.from(new Set(pool));
  if (uniquePool.length <= n) return uniquePool;
  // 정렬 전에 섞어야 동점 후보가 매번 같은 순서로 뽑히지 않는다
  // (Array#sort는 stable이라 동점이면 입력 순서가 그대로 남는다).
  const ranked = shuffle(uniquePool, seed)
    .map((value) => ({ value, weight: score(value) }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, Math.max(n, Math.round(n * windowMult)))
    .map((entry) => entry.value);
  return shuffle(ranked, seed + 7).slice(0, n);
}

const shuffle = seededShuffle;

/** 활용형 → 원형 문제에 쓰는 형 (기본형 위주, 수동·가능까지 / 형용사는 공통형). */
const DICT_QUIZ_FORMS: readonly ConjugationForm[] = ["ta", "te", "nai", "masu", "potential", "passive", "volitional", "conditional"];
const DICT_QUIZ_ADJ_FORMS: readonly AdjectiveForm[] = ["negative", "past", "past_negative", "te", "conditional"];

type Inflectable = { kind: "verb"; group: Exclude<VerbGroup, "not_verb"> } | { kind: "adj"; group: Exclude<AdjGroup, "not_adj"> };

function inflectable(v: VocabCard): Inflectable | null {
  if (v.verbGroup && v.verbGroup !== "not_verb") return { kind: "verb", group: v.verbGroup };
  if (v.adjGroup && v.adjGroup !== "not_adj") return { kind: "adj", group: v.adjGroup };
  return null;
}

/** 이 단어의 `form` 꼴들(한자·가나). 그 형이 없으면 []. */
function formsOf(v: VocabCard, form: string): string[] {
  const inf = inflectable(v);
  try {
    if (inf?.kind === "verb") return conjugateAll(v.word, v.reading, inf.group, form as ConjugationForm);
    if (inf?.kind === "adj") return conjugateAdjAll(v.word, v.reading, inf.group, form as AdjectiveForm);
  } catch {
    /* 이 형은 없음 */
  }
  return [];
}

/**
 * 활용형 → 원형: 「行った」「高くなかった」를 보여 주고 원형을 고른다. 실제 문장·듣기에서
 * 만나는 건 활용된 꼴이라, 원형으로 되돌리는 연습이 따로 필요하다. 오답은 같은 품사에서
 * 같은 그룹·같은 어미를 우선(고르기 어렵게), 같은 꼴이 나오는 단어(行く/行う → 行った)는
 * 뺀다. 동사·형용사가 아니거나 오답이 모자라면 null.
 */
export function generateDictionaryFormQuiz(
  card: VocabCard,
  seed: number,
): { form: ConjugationForm | AdjectiveForm; formLabel: string; shown: string; shownReading: string; correct: string; choices: string[] } | null {
  const inf = inflectable(card);
  if (!inf) return null;
  const pool: readonly string[] = inf.kind === "verb" ? DICT_QUIZ_FORMS : DICT_QUIZ_ADJ_FORMS;
  const form = pool[hashSeed(card.id, seed) % pool.length] as ConjugationForm | AdjectiveForm;
  let shown: string;
  let shownReading: string;
  try {
    if (inf.kind === "verb") {
      shown = conjugate(card.word, inf.group, form as ConjugationForm);
      shownReading = conjugate(card.reading, inf.group, form as ConjugationForm);
    } else {
      shown = conjugateAdj(card.word, inf.group, form as AdjectiveForm);
      shownReading = conjugateAdj(card.reading, inf.group, form as AdjectiveForm);
    }
  } catch {
    return null;
  }
  const label = (v: VocabCard) => v.ruby ?? v.word;
  const seen = new Set([card.word]);
  const candidates = cards().vocab.filter((v) => {
    if (v.id === card.id || seen.has(v.word) || inflectable(v)?.kind !== inf.kind) return false;
    const fs = formsOf(v, form);
    if (fs.includes(shown) || fs.includes(shownReading)) return false;
    seen.add(v.word);
    return true;
  });
  const ending = card.reading.slice(-1);
  const alike = seededShuffle(
    candidates.filter((v) => inflectable(v)?.group === inf.group && v.reading.slice(-1) === ending),
    seed + 5,
  );
  const rest = seededShuffle(candidates.filter((v) => !alike.includes(v)), seed + 6);
  const picked = [...alike.slice(0, 2), ...rest].slice(0, 3);
  if (picked.length < 3) return null;
  const formLabel = inf.kind === "verb" ? FORM_LABELS_KO[form as ConjugationForm] : ADJ_FORM_LABELS_KO[form as AdjectiveForm];
  return { form, formLabel, shown, shownReading, ...generateChoices(label(card), picked.map(label), seed + 7) };
}
