"use client";

import { fitFontSize } from "@/lib/fit-text";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LevelEmpty, SubjectLevelChips } from "@/components/LevelChips";
import { RunKey } from "@/components/RunKey";
import { levelOf } from "@/lib/levels";
import { difficultyOfJlpt, quantizeRating, ratingOf } from "@/lib/rating";
import { useIdsAtLevel, useLevel } from "@/lib/use-level";
import { ModePageShell } from "@/components/ModePageShell";
import { QuizCard } from "@/components/QuizCard";
import { EmptyCardsState } from "@/components/EmptyCardsState";
import { RubyText } from "@/components/Furigana";
import { SpeakingCard } from "@/components/SpeakingCard";
import { DictationCard } from "@/components/DictationCard";
import { SessionSummary } from "@/components/SessionSummary";
import { useCardsStore } from "@/lib/cards-store";
import { useLocalPref } from "@/lib/use-local-pref";
import { explainVocabChoice } from "@/components/explain-vocab-choice";
import {
  generateChoices,
  generateVocabChoices,
  getSentence,
  getVocab,
  pickTranslationDistractors,
} from "@/lib/data";
import { weightedShuffleIds } from "@/lib/deck";
import { dictationReading } from "@/lib/dictation";
import { speak, speakSlow } from "@/lib/tts";
import { useIsClient, useClientNow } from "@/lib/use-is-client";
import { useQuizRun } from "@/lib/use-quiz-run";
import { useStore } from "@/lib/store";
import { takeSlow } from "@/lib/srs";
import { seededRandom } from "@/lib/prng";
import { MINIMAL_PAIRS, PAIR_KIND_KO, pairById, type PairWord } from "@/lib/minimal-pairs";
import { NUM_KINDS, makeNumQuiz, readShown, type NumKind } from "@/lib/listening-numbers";
import { SpeakButton } from "@/components/SpeakButton";

/*
 * 듣기 결과는 SRS 모드 "listening"에 따로 쌓는다 (cardId = `word:…` · `sent:…` ·
 * `dict:…` · `pair:…` · `num:<kind>`). 단어 SRS 박스는 "글자를 보고 아는가"를 재는
 * 값이라 귀로 맞힌 결과를 섞으면 오염된다 — 그래서 같은 카드라도 모드를 나눈다.
 * 말하기 탭은 듣기가 아니라 기록하지 않는다.
 */
export default function ListeningPage() {
  return (
    <Suspense fallback={null}>
      <RunKey>
        <KindSwitch />
      </RunKey>
    </Suspense>
  );
}

type Kind = "word" | "sentence" | "pair" | "number" | "dictation" | "speaking";
const KINDS: readonly Kind[] = ["word", "sentence", "pair", "number", "dictation", "speaking"];

function KindSwitch() {
  const k = useSearchParams().get("kind") as Kind | null;
  const kind: Kind = k && KINDS.includes(k) ? k : "word";
  if (kind === "speaking") return <Speaking />;
  if (kind === "dictation") return <Dictation />;
  if (kind === "pair") return <Pairs />;
  if (kind === "number") return <Numbers />;
  return <Listening key={kind} kind={kind} />;
}

const seedOnce = () => Math.floor(Math.random() * 1_000_000);

/** 듣기 한 문제의 결과 기록: SRS(listening) + ◯/✕ 통계 + 포인트(review 경유). */
function useListenRecord() {
  const review = useStore((s) => s.review);
  const recordQuizResult = useStore((s) => s.recordQuizResult);
  return useCallback(
    (cardId: string, ok: boolean, typed = false, earnKey?: string) => {
      // 듣는 시간까지 응답 시간에 들어가 "느림" 판정이 무의미하다 — 버린다.
      takeSlow();
      review("listening", cardId, ok, typed ? "typed" : "choice", undefined, earnKey);
      recordQuizResult("listening", ok);
    },
    [review, recordQuizResult],
  );
}

/** 듣기 박스로 가중한 덱 — 자주 틀린 것이 더 자주 나온다. */
function useListenDeck(ids: readonly string[], prefix: string, seed: number, subject?: ListenSubject) {
  const getBox = useStore((s) => s.getBox);
  const near = useNearLevel(subject);
  return useMemo(
    () => weightedShuffleIds(ids, (id) => getBox("listening", `${prefix}:${id}`), seed, near),
    [ids, prefix, seed, getBox, near],
  );
}

type ListenSubject = "vocab" | "sentence" | "expression";

/** 난이도 가중: 고른 레벨이 있으면 그 레벨, 아니면 같은 과목의 레이팅 근처. 소리·숫자 탭은 레벨이 없다. */
function useNearLevel(subject?: ListenSubject) {
  const { level } = useLevel(subject ?? "vocab");
  const tier = quantizeRating(ratingOf(useStore((s) => s.ratings), subject ?? "vocab"));
  const cards = useCardsStore();
  return useMemo(
    () =>
      subject && {
        difficultyOf: (id: string) => difficultyOfJlpt(levelOf(subject, id, cards) ?? 4),
        rating: level ? difficultyOfJlpt(level) : tier,
      },
    [subject, level, tier, cards],
  );
}

function Shell({ active, levels, children }: { active: Kind; levels?: ListenSubject; children?: React.ReactNode }) {
  return (
    <ModePageShell
      title="聞き取り"
      statKey="listening"
      dueKey="listening"
      afterHeader={
        <>
          <KindTabs active={active} />
          {levels && <SubjectLevelChips subject={levels} />}
        </>
      }
    >
      {children}
    </ModePageShell>
  );
}

const noSpeech = (
  <p className="text-body text-[color:var(--fg-faint)]">
    이 브라우저는 음성 재생을 지원하지 않아 듣기 퀴즈를 쓸 수 없어요.
  </p>
);

function Listening({ kind }: { kind: "word" | "sentence" }) {
  const allVocab = useCardsStore((st) => st.vocab);
  const sentence = kind === "sentence";
  const mounted = useIsClient();
  const wordIds = useCardsStore((s) => s.vocabIds);
  const sentenceIds = useCardsStore((s) => s.sentenceIds);
  const subject = sentence ? "sentence" : "vocab";
  const ids = useIdsAtLevel(subject, sentence ? sentenceIds : wordIds, useLevel(subject).level);
  const prefix = sentence ? "sent" : "word";
  const [seed] = useState(seedOnce);
  const [index, setIndex] = useState(0);
  const deck = useListenDeck(ids, prefix, seed, subject);
  const run = useQuizRun(deck.length);
  const record = useListenRecord();

  const shell = (children?: React.ReactNode) => <Shell active={kind} levels={subject}>{children}</Shell>;

  if (!mounted) return shell();
  if (!("speechSynthesis" in window)) return shell(noSpeech);
  if (ids.length === 0)
    return shell(<EmptyCardsState label="단어 카드가 아직 없어요." hint="scripts/add-vocab.ts로 시드 필요" />);
  if (run.summary)
    return shell(<SessionSummary summary={run.summary} onRetry={run.retryMissed} onNext={run.next} />);

  const resolve = (id: string, ok: boolean, label: string, answer: string) => {
    if (!run.retrying) record(`${prefix}:${id}`, ok);
    run.record(id, ok, label, answer, undefined, `listening:${prefix}:${id}`);
    if (!run.retrying) setIndex((i) => i + 1);
  };

  if (sentence) {
    const card = getSentence(run.retryId ?? deck[index % deck.length]);
    if (!card) return shell();
    // 보기: 정답 번역 + 덱의 다른 문장 번역 3개 (seed로 결정적).
    const others = deck
      .filter((id) => id !== card.id)
      .map((id) => getSentence(id)?.translation)
      .filter((t): t is string => !!t && t !== card.translation);
    const picked = pickTranslationDistractors(card.translation, others, seed + index);
    const { choices, correct } = generateChoices(card.translation, picked, seed + index);
    const full = card.sentence.replace("＿＿＿", card.blank);
    const ruby = (card.sentenceRuby ?? card.sentence).replace(
      "＿＿＿",
      card.blankRuby ?? card.blank,
    );
    return shell(
      <QuizCard
        key={card.id}
        question={<ListenPrompt text={full} />}
        minQuestionHeight={0}
        input={{ mode: "choice", choices, correct, choiceFontFamily: "var(--font-kr-sans)" }}
        explainChoice={(choice) => {
          // 고른 번역은 어떤 문장의 뜻인지 — 들은 문장과 비교해 볼 수 있게.
          const other = deck.map((id) => getSentence(id)).find((c) => c && c.id !== card.id && c.translation === choice);
          return other ? (
            <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }} className="text-[color:var(--fg)]">
              {other.sentence.replace("＿＿＿", other.blank)}
            </span>
          ) : null;
        }}
        back={
          <div className="flex flex-col gap-3">
            <div
              className="text-h2 leading-[1.8] font-medium"
              style={{ fontFamily: "var(--font-jp-serif)", color: "var(--fg)" }}
            >
              <RubyText text={ruby} />
            </div>
            <div className="text-small text-[color:var(--fg-soft)] leading-relaxed break-keep [overflow-wrap:anywhere]">
              {card.translation}
            </div>
          </div>
        }
        speak={full}
        // 「내 메모」·자주 틀림 집계는 듣기 기록과 같은 키 (단어 SRS와 섞지 않는다)
        memoKey={`listening:sent:${card.id}`}
        onResolved={(ok) => resolve(card.id, ok, full, card.translation)}
      />,
    );
  }

  const card = getVocab(run.retryId ?? deck[index % deck.length]);
  if (!card) return shell();
  const { choices, correct } = generateVocabChoices(card, "recognition", seed + index);

  return shell(
    <QuizCard
      key={card.id}
      question={<ListenPrompt text={card.reading} />}
      explainChoice={(choice) => explainVocabChoice(allVocab, card, "recognition", choice)}
      minQuestionHeight={0}
      input={{
        mode: "choice",
        choices,
        correct,
        choiceFontFamily: "var(--font-kr-sans)",
      }}
      // 정답을 맞힌 뒤에만 글자를 보여준다 (후리가나 포함).
      back={
        <div>
          <div style={{ containerType: "inline-size" }}>
            <div
              className="leading-tight font-semibold"
              style={{
                fontSize: fitFontSize(56, card.word, 28),
                fontFamily: "var(--font-jp-serif)",
                letterSpacing: "-0.02em",
                color: "var(--fg)",
              }}
            >
              {card.ruby ? <RubyText text={card.ruby} /> : card.word}
            </div>
          </div>
          {!card.ruby && card.reading !== card.word && (
            <div
              className="text-[16px] text-[color:var(--fg-faint)]"
              style={{ fontFamily: "var(--font-jp-sans)" }}
            >
              {card.reading}
            </div>
          )}
          <div className="mt-3 text-small text-[color:var(--fg-soft)]">
            {card.koreanMeanings.join(", ")}
          </div>
        </div>
      }
      speak={card.reading}
      memoKey={`listening:word:${card.id}`}
      onResolved={(ok) => resolve(card.id, ok, card.word, card.koreanMeanings[0] ?? "")}
    />,
  );
}

const PAIR_IDS = MINIMAL_PAIRS.map((p) => p.id);

/** 소리 구별: 최소쌍 중 하나를 들려주고 둘 중 고르기. 정답 공개 때 두 소리를 번갈아 들을 수 있다. */
function Pairs() {
  const mounted = useIsClient();
  const [seed] = useState(seedOnce);
  const [index, setIndex] = useState(0);
  const deck = useListenDeck(PAIR_IDS, "pair", seed);
  const run = useQuizRun(deck.length);
  const record = useListenRecord();
  const shell = (children?: React.ReactNode) => <Shell active="pair">{children}</Shell>;

  if (!mounted) return shell();
  if (!("speechSynthesis" in window)) return shell(noSpeech);
  if (run.summary)
    return shell(<SessionSummary summary={run.summary} onRetry={run.retryMissed} onNext={run.next} />);

  const pair = pairById.get(run.retryId ?? deck[index % deck.length]);
  if (!pair) return shell();
  const target = seededRandom(seed + index)() < 0.5 ? pair.a : pair.b;
  const other = target === pair.a ? pair.b : pair.a;
  const { choices, correct } = generateChoices(target.kana, [other.kana], seed + index);

  return shell(
    <QuizCard
      key={`${pair.id}:${index}`}
      question={<ListenPrompt text={target.kana} label={`들린 말은? · ${PAIR_KIND_KO[pair.kind]}`} />}
      minQuestionHeight={0}
      input={{ mode: "choice", choices, correct, choiceFontFamily: "var(--font-jp-sans)" }}
      back={
        <div className="flex flex-col">
          {[pair.a, pair.b].map((wd) => (
            <PairRow key={wd.kana} word={wd} heard={wd === target} />
          ))}
        </div>
      }
      memoKey={`listening:pair:${pair.id}`}
      onResolved={(ok) => {
        if (!run.retrying) record(`pair:${pair.id}`, ok);
        run.record(pair.id, ok, target.kana, target.ko, undefined, `listening:pair:${pair.id}`);
        if (!run.retrying) setIndex((i) => i + 1);
      }}
    />,
  );
}

function PairRow({ word, heard }: { word: PairWord; heard: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-[color:var(--line)]">
      <div className="min-w-0">
        <div
          className={`text-h2 font-medium ${heard ? "text-[color:var(--fg)]" : "text-[color:var(--fg-faint)]"}`}
          style={{ fontFamily: "var(--font-jp-sans)" }}
        >
          {word.kana}
          {word.word !== word.kana && (
            <span className="ml-2 text-small" style={{ fontFamily: "var(--font-jp-serif)" }}>
              {word.word}
            </span>
          )}
        </div>
        <div className="text-caption text-[color:var(--fg-soft)]">
          {word.ko}
          {heard && <span className="ml-2 text-[color:var(--accent-progress-text)]">들린 말</span>}
        </div>
      </div>
      <button
        type="button"
        onClick={() => speak(word.kana)}
        aria-label={`${word.kana} 듣기`}
        className="shrink-0 min-h-11 px-3 text-small border border-[color:var(--line)] rounded-sm text-[color:var(--fg)]"
      >
        듣기
      </button>
    </div>
  );
}

const NUM_DECK_LEN = 20;
const NUM_PROMPT: Record<NumKind, string> = {
  price: "들린 가격은?",
  time: "들린 시각은?",
  date: "들린 날짜는?",
  counter: "들린 수는?",
};

/**
 * 숫자 듣기: 종류(가격·시각·날짜·조수사)를 듣기 박스로 가중해 뽑고, 문제는 시드로 생성.
 * 문제 id `<kind>#<n>` 안에 시드가 들어 있어 다시 풀기가 같은 수를 다시 묻는다.
 */
function Numbers() {
  const mounted = useIsClient();
  const getBox = useStore((s) => s.getBox);
  const [seed] = useState(seedOnce);
  const [index, setIndex] = useState(0);
  const deck = useMemo(() => {
    const rnd = seededRandom(seed);
    const weights = NUM_KINDS.map((k) => 1 / getBox("listening", `num:${k}`));
    const total = weights.reduce((a, b) => a + b, 0);
    return Array.from({ length: NUM_DECK_LEN }, () => {
      let r = rnd() * total;
      return NUM_KINDS.find((_, i) => (r -= weights[i]) < 0) ?? NUM_KINDS[0];
    });
  }, [seed, getBox]);
  const run = useQuizRun(deck.length);
  const record = useListenRecord();
  const shell = (children?: React.ReactNode) => <Shell active="number">{children}</Shell>;

  if (!mounted) return shell();
  if (!("speechSynthesis" in window)) return shell(noSpeech);
  if (run.summary)
    return shell(<SessionSummary summary={run.summary} onRetry={run.retryMissed} onNext={run.next} />);

  const id = run.retryId ?? `${deck[index % deck.length]}#${index}`;
  const [kind, n] = id.split("#") as [NumKind, string];
  const q = makeNumQuiz(kind, seed * 31 + Number(n));
  const { choices, correct } = generateChoices(q.answer, q.distractors, seed + Number(n));

  return shell(
    <QuizCard
      key={id}
      question={<ListenPrompt text={q.reading} label={NUM_PROMPT[kind]} />}
      minQuestionHeight={0}
      input={{ mode: "choice", choices, correct, choiceFontFamily: "var(--font-jp-sans)" }}
      explainChoice={(choice) => {
        // 고른 수는 어떻게 들리는지 — 정답 소리와 번갈아 들어 보며 귀로 구별한다.
        const r = readShown(kind, choice);
        return r ? (
          <span className="inline-flex items-center gap-1 align-middle">
            <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }} className="text-[color:var(--fg)]">
              {choice} = {r}
            </span>
            <SpeakButton text={r} />
          </span>
        ) : null;
      }}
      back={
        <div className="flex flex-col gap-1">
          <div className="text-h1 font-semibold tabular-nums text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {q.answer}
          </div>
          <div className="text-body text-[color:var(--fg-soft)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {q.reading}
          </div>
          {q.note && <div className="text-caption text-[color:var(--fg-faint)] break-keep [overflow-wrap:anywhere]">{q.note}</div>}
        </div>
      }
      speak={q.reading}
      onResolved={(ok) => {
        // SRS는 종류별 카드 하나, 포인트는 문제마다 (종류당 하루 2번 상한에 막히지 않게).
        if (!run.retrying) record(`num:${kind}`, ok, false, `listening:num:${q.answer}:${q.reading}`);
        run.record(id, ok, q.answer, q.reading);
        if (!run.retrying) setIndex((i) => i + 1);
      }}
    />,
  );
}

// 받아쓰기: 짧은 표현 카드 중 읽기를 후리가나에서 뽑을 수 있는 것만 (표현 덱은 읽기만 빌린다).
const MAX_DICTATION_LEN = 24;

function useExpressionDeck(prefix: string | null) {
  const expressionIds = useIdsAtLevel("expression", useCardsStore((s) => s.expressionIds), useLevel("expression").level);
  const near = useNearLevel("expression");
  const expressionById = useCardsStore((s) => s.expressionById);
  const getBox = useStore((s) => s.getBox);
  const [seed] = useState(seedOnce);
  const [index, setIndex] = useState(0);
  const deck = useMemo(() => {
    const ok = expressionIds.filter((id) => {
      const c = expressionById.get(id);
      const r = c && dictationReading(c.ruby ?? c.expression_jp);
      return !!r && r.length <= MAX_DICTATION_LEN;
    });
    return weightedShuffleIds(ok, (id) => (prefix ? getBox("listening", `${prefix}:${id}`) : 1), seed, near);
  }, [expressionIds, expressionById, seed, prefix, getBox, near]);
  return { expressionById, deck, index, setIndex };
}

type DictSource = "expression" | "sentence" | "word";
const isDictSource = (r: string): r is DictSource => r === "expression" || r === "sentence" || r === "word";
/** 출처별 SRS 키 접두어 (listening 모드). 표현은 예전 키 "dict"를 그대로 쓴다. */
const DICT_PREFIX: Record<DictSource, string> = { expression: "dict", sentence: "dicts", word: "dictw" };
const DICT_SUBJECT: Record<DictSource, ListenSubject> = { expression: "expression", sentence: "sentence", word: "vocab" };
const DICT_SOURCE_LABEL: Record<DictSource, string> = { expression: "표현", sentence: "문장", word: "단어" };
const MAX_DICTATION_SENTENCE_LEN = 30;

interface DictItem {
  id: string;
  markup: string;
  reading: string;
  /** 정답 공개 뒤 보여 줄 한국어 뜻 */
  ko: string;
  /** 세션 요약용 원문 */
  plain: string;
}

/** 받아쓰기 출제 목록. 읽기를 가나로 뽑을 수 있는 것만, 너무 긴 문장은 뺀다. */
function useDictItems(source: DictSource): DictItem[] {
  const expressions = useCardsStore((s) => s.expressions);
  const sentences = useCardsStore((s) => s.sentences);
  const vocab = useCardsStore((s) => s.vocab);
  return useMemo(() => {
    const out: DictItem[] = [];
    if (source === "expression") {
      for (const c of expressions) {
        const markup = c.ruby ?? c.expression_jp;
        const reading = dictationReading(markup);
        if (reading && reading.length <= MAX_DICTATION_LEN)
          out.push({ id: c.id, markup, reading, ko: c.translation_ko, plain: c.expression_jp });
      }
    } else if (source === "sentence") {
      for (const c of sentences) {
        const markup = (c.sentenceRuby ?? c.sentence).replace("＿＿＿", c.blankRuby ?? c.blank);
        const reading = dictationReading(markup);
        if (reading && reading.length <= MAX_DICTATION_SENTENCE_LEN)
          out.push({ id: c.id, markup, reading, ko: c.translation, plain: c.sentence.replace("＿＿＿", c.blank) });
      }
    } else {
      for (const v of vocab) {
        // 가나만인 단어는 너무 쉽고, 한 글자는 소리만으로 가르기 어렵다.
        if (v.reading === v.word || v.reading.length < 2) continue;
        out.push({ id: v.id, markup: v.ruby ?? v.word, reading: v.reading, ko: v.koreanMeanings[0] ?? "", plain: v.word });
      }
    }
    return out;
  }, [source, expressions, sentences, vocab]);
}

function Dictation() {
  const mounted = useIsClient();
  const [source, setSource] = useLocalPref<DictSource>("jikari-dict-source", "expression", isDictSource);
  const subject = DICT_SUBJECT[source];
  const all = useDictItems(source);
  const ids = useIdsAtLevel(subject, useMemo(() => all.map((i) => i.id), [all]), useLevel(subject).level);
  const prefix = DICT_PREFIX[source];
  const [seed] = useState(seedOnce);
  const [index, setIndex] = useState(0);
  const byId = useMemo(() => new Map(all.map((i) => [i.id, i])), [all]);
  const deck = useListenDeck(ids, prefix, seed, subject);
  const run = useQuizRun(deck.length);
  const record = useListenRecord();
  const shell = (children?: React.ReactNode) => (
    <Shell active="dictation" levels={subject}>
      <div role="tablist" aria-label="받아쓰기 출처" className="flex gap-2 mb-6">
        {(Object.keys(DICT_SOURCE_LABEL) as DictSource[]).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={source === k}
            onClick={() => {
              setSource(k);
              setIndex(0);
              run.next();
            }}
            className={`min-h-[36px] px-3 rounded-sm border text-caption tracking-wide transition-colors ${
              source === k
                ? "border-[color:var(--fg)] text-[color:var(--fg)]"
                : "border-[color:var(--line)] text-[color:var(--fg-faint)] hover:text-[color:var(--fg-soft)]"
            }`}
          >
            {DICT_SOURCE_LABEL[k]}
          </button>
        ))}
      </div>
      {children}
    </Shell>
  );

  if (!mounted) return shell();
  if (!("speechSynthesis" in window)) return shell(noSpeech);
  if (deck.length === 0)
    return shell(all.length > 0 ? <LevelEmpty /> : <EmptyCardsState label="받아쓰기할 카드가 아직 없어요." hint="카드 시드 필요" />);
  if (run.summary)
    return shell(<SessionSummary summary={run.summary} onRetry={run.retryMissed} onNext={run.next} />);

  const item = byId.get(run.retryId ?? deck[index % deck.length]);
  if (!item) return shell();
  return shell(
    <DictationCard
      key={`${source}:${item.id}`}
      item={item}
      reading={item.reading}
      memoKey={`listening:${prefix}:${item.id}`}
      prompt={<ListenPrompt text={item.reading} label="들리는 대로 써 보세요" />}
      onResolved={(ok) => {
        if (!run.retrying) record(`${prefix}:${item.id}`, ok, true);
        run.record(item.id, ok, item.plain, item.ko, undefined, `listening:${prefix}:${item.id}`);
        if (!run.retrying) setIndex((i) => i + 1);
      }}
    />,
  );
}

function Speaking() {
  const mounted = useIsClient();
  const earnPractice = useStore((s) => s.earnPractice);
  const { expressionById, deck, index, setIndex } = useExpressionDeck(null);
  const run = useQuizRun(deck.length);
  const shell = (children?: React.ReactNode) => <Shell active="speaking" levels="expression">{children}</Shell>;
  if (!mounted) return shell();
  if (deck.length === 0)
    return shell(<EmptyCardsState label="말하기 할 표현이 아직 없어요." hint="표현 카드 시드 필요" />);
  if (run.summary)
    return shell(<SessionSummary summary={run.summary} onRetry={run.retryMissed} onNext={run.next} />);
  const card = expressionById.get(run.retryId ?? deck[index % deck.length]);
  const markup = card && (card.ruby ?? card.expression_jp);
  const reading = markup ? dictationReading(markup) : null;
  if (!card || !reading) return shell();
  return shell(
    <SpeakingCard
      key={card.id}
      card={card}
      reading={reading}
      memoKey={`expression:${card.id}`}
      onResolved={(ok, heard) => {
        // 연습이라 SRS는 그대로 (표현 SRS는 순발력 말하기 몫), 경험치만
        if (!run.retrying) earnPractice(`speak:${card.id}`, ok, true, heard);
        run.record(card.id, ok, card.expression_jp, card.translation_ko, undefined, `expression:${card.id}`);
        if (!run.retrying) setIndex((i) => i + 1);
      }}
    />,
  );
}

function ListenPrompt({ text, label = "들리는 말의 뜻은?" }: { text: string; label?: string }) {
  const [played, setPlayed] = useState(false);
  const btn =
    "inline-flex items-center justify-center rounded-sm border border-[color:var(--fg)] px-6 text-body font-medium text-[color:var(--fg)] hover:bg-[color:var(--bg-deep)] transition-colors";
  return (
    <div className="flex flex-col gap-3">
      <p className="text-caption tracking-label text-[color:var(--fg-faint)]">
        {label}
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => {
            speak(text);
            setPlayed(true);
          }}
          style={{ minHeight: 56 }}
          className={btn}
        >
          {played ? "다시 듣기" : "듣기"}
        </button>
        {played && (
          <button
            type="button"
            onClick={() => speakSlow(text)}
            style={{ minHeight: 56 }}
            className={btn}
          >
            천천히
          </button>
        )}
      </div>
    </div>
  );
}

/** 탭별 듣기 복습 대기 수 — cardId 접두어로 나눈다. */
const PREFIX_TAB: Record<string, Kind> = { word: "word", sent: "sentence", pair: "pair", num: "number", dict: "dictation", dicts: "dictation", dictw: "dictation" };

function useDueByTab(): Partial<Record<Kind, number>> {
  const states = useStore((s) => s.learningStates);
  const now = useClientNow();
  return useMemo(() => {
    const out: Partial<Record<Kind, number>> = {};
    if (now === null) return out;
    for (const s of Object.values(states)) {
      if (s.mode !== "listening" || s.lastReviewed === 0 || s.nextDue > now) continue;
      const tab = PREFIX_TAB[s.cardId.slice(0, s.cardId.indexOf(":"))];
      if (tab) out[tab] = (out[tab] ?? 0) + 1;
    }
    return out;
  }, [states, now]);
}

const TAB_LABEL: Record<Kind, string> = {
  word: "단어",
  sentence: "문장",
  pair: "소리",
  number: "숫자",
  dictation: "받아쓰기",
  speaking: "말하기",
};

function KindTabs({ active }: { active: Kind }) {
  const due = useDueByTab();
  const ref = useRef<HTMLDivElement>(null);
  // 넘칠 때(좁은 폭)는 고른 탭이 보이게 옆으로만 민다 — scrollIntoView는 세로로도 움직인다.
  useEffect(() => {
    const box = ref.current;
    const tab = box?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (box && tab) box.scrollLeft = tab.offsetLeft - box.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2;
  }, [active]);
  return (
    <div
      ref={ref}
      role="tablist"
      aria-label="듣기 종류"
      className="flex gap-2 sm:gap-4 mb-8 border-b border-[color:var(--line)] overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
    >
      {KINDS.map((k) => (
        <Link
          key={k}
          role="tab"
          aria-selected={active === k}
          href={k === "word" ? "/listening" : `/listening?kind=${k}`}
          className={`shrink-0 inline-flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] py-2 -mb-px border-b-2 text-small tracking-wide transition-colors ${
            active === k
              ? "text-[color:var(--fg)] border-[color:var(--accent-korean)]"
              : "text-[color:var(--fg-faint)] border-transparent hover:text-[color:var(--fg-soft)]"
          }`}
        >
          {TAB_LABEL[k]}
          {(due[k] ?? 0) > 0 && (
            <span className="text-tiny tabular-nums text-[color:var(--accent-progress-text)]" aria-label={`복습 ${due[k]}장`}>
              {due[k]}
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}
