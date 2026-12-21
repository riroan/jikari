"use client";

import { fitFontSize } from "@/lib/fit-text";
import { GrammarQuizBack } from "@/components/GrammarQuizBack";
import { KanjiBack } from "@/components/KanjiBack";
import { explainKanjiReadingChoice } from "@/components/explain-kanji-reading";
import { explainGrammarChoice, explainParticleChoice } from "@/components/explain-grammar-choice";
import { QuizCard } from "@/components/QuizCard";
import { explainSentenceChoice } from "@/components/explain-sentence-choice";
import { explainVocabChoice } from "@/components/explain-vocab-choice";
import { useCardsStore } from "@/lib/cards-store";
import { ExpressionQuiz } from "@/components/ExpressionParts";
import { RubyText } from "@/components/Furigana";
import { SentenceFilled } from "@/components/SentenceFilled";
import {
  generateGrammarQuizChoices,
  generateKanjiChoices,
  generateSentenceChoices,
  generateVocabChoices,
} from "@/lib/data";
import { chooseDirection } from "@/lib/data";
import { pickMode } from "@/lib/srs";
import { useKanjiMissExample, useVocabMissExample } from "@/lib/use-miss-example";
import { normalizeJapanese } from "@/lib/normalize";
import type {
  ChapterMember,
  ExpressionCard,
  GrammarCard,
  KanjiCard,
  SentenceCard,
  VocabCard,
} from "@/lib/types";

/**
 * Per-chapter quiz dispatcher. Chapter members span 4 modes:
 *   kanji / vocab / sentence (vocab + particle category) / grammar
 * (conjugation/adjective derive from vocab — chapter_members never references them.)
 *
 * Each mode renders its own quiz UI by reusing the same primitives as the
 * top-level mode pages (QuizCard). On answer:
 *   - SRS key is computed mode-appropriately (grammar gets pattern:/particle: prefix)
 *   - parent's onResolved receives (cardKey, wasCorrect, answerMode)
 */

export interface ChapterQuizContext {
  member: ChapterMember;
  card: KanjiCard | VocabCard | SentenceCard | GrammarCard | ExpressionCard;
  /** Stable per-card seed so question form is consistent within a session. */
  seed: number;
  /** SRS box for this card under its native (subtyped) key. */
  box: 1 | 2 | 3 | 4 | 5;
  /** When ≥ this box, vocab/kanji switch to typed mode. */
  typingThreshold: 0 | 2 | 3 | 4 | 5;
  /** Called after feedback. Args: (mode-string-for-srs, srsCardId, wasCorrect, answerMode). */
  onResolved: (
    mode: "kanji" | "vocab" | "sentence" | "grammar" | "expression",
    srsCardId: string,
    wasCorrect: boolean,
    answerMode: "choice" | "typed",
  ) => void;
}

export function ChapterQuizCard(ctx: ChapterQuizContext) {
  const { member } = ctx;
  switch (member.mode) {
    case "kanji":
      return <KanjiSlot {...ctx} card={ctx.card as KanjiCard} />;
    case "vocab":
      return <VocabSlot {...ctx} card={ctx.card as VocabCard} />;
    case "sentence":
      return <SentenceSlot {...ctx} card={ctx.card as SentenceCard} />;
    case "grammar":
      return <GrammarSlot {...ctx} card={ctx.card as GrammarCard} />;
    case "expression": {
      const c = ctx.card as ExpressionCard;
      return (
        <ExpressionQuiz
          card={c}
          direction={chooseDirection(ctx.box, c.id, ctx.seed)}
          seed={ctx.seed}
          onResolved={(ok) => ctx.onResolved("expression", c.id, ok, "choice")}
        />
      );
    }
    default:
      // conjugation/adjective shouldn't appear in chapter_members.
      return null;
  }
}

// ─── KANJI ──────────────────────────────────────────────────────────────────
function KanjiSlot({
  card,
  seed,
  box,
  typingThreshold,
  onResolved,
}: Omit<ChapterQuizContext, "card" | "member"> & { card: KanjiCard }) {
  const answerMode = pickMode(box, typingThreshold);
  const missExample = useKanjiMissExample(card);
  const allKanji = useCardsStore((st) => st.kanji);
  const qType: "on" | "kun" =
    card.onReadings.length > 0 && card.kunReadings.length > 0
      ? seed % 2 === 0
        ? "on"
        : "kun"
      : card.onReadings.length > 0
        ? "on"
        : "kun";
  const readings = qType === "on" ? card.onReadings : card.kunReadings;

  const input =
    answerMode === "choice"
      ? (() => {
          const c = generateKanjiChoices(card, qType, seed);
          return {
            mode: "choice" as const,
            choices: c.choices,
            correct: c.correct,
          };
        })()
      : {
          mode: "typed" as const,
          lang: "ja" as const,
          acceptableAnswers: readings.map((r) =>
            normalizeJapanese(r.replace(/[.．]/g, "")),
          ),
        };

  return (
    <QuizCard
      memoKey={`kanji:${card.id}`}
      missExample={missExample}
      explainChoice={(choice) => explainKanjiReadingChoice(allKanji, card, qType, choice)}
      question={
        <div
          className="text-hero leading-none font-semibold"
          style={{
            fontFamily: "var(--font-jp-serif)",
            letterSpacing: "-0.02em",
            color: "var(--fg)",
          }}
        >
          {card.kanji}
        </div>
      }
      subtitle={qType === "on" ? "音読み · 음독 (중국에서 온 한자음)" : "訓読み · 훈독 (일본 고유어로 읽기)"}
      input={input}
      back={<KanjiBack card={card} />}
      onResolved={(correct) => onResolved("kanji", card.id, correct, answerMode)}
    />
  );
}

// ─── VOCAB ──────────────────────────────────────────────────────────────────
function VocabSlot({
  card,
  seed,
  box,
  typingThreshold,
  onResolved,
}: Omit<ChapterQuizContext, "card" | "member"> & { card: VocabCard }) {
  const answerMode = pickMode(box, typingThreshold);
  const missExample = useVocabMissExample(card);
  const allVocab = useCardsStore((st) => st.vocab);
  const input =
    answerMode === "choice"
      ? (() => {
          const c = generateVocabChoices(card, "recognition", seed);
          return {
            mode: "choice" as const,
            choices: c.choices,
            correct: c.correct,
            choiceFontFamily: "var(--font-kr-sans)",
          };
        })()
      : {
          mode: "typed" as const,
          lang: "ko" as const,
          acceptableAnswers: card.koreanMeanings,
        };

  return (
    <QuizCard
      memoKey={`vocab:${card.id}`}
      missExample={missExample}
      explainChoice={(choice) => explainVocabChoice(allVocab, card, "recognition", choice)}
      speak={card.reading}
      question={
        <div>
          <div style={{ containerType: "inline-size" }}>
            <div
              className="leading-tight font-semibold mb-2"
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
        </div>
      }
      subtitle="의미는?"
      input={input}
      onResolved={(correct) => onResolved("vocab", card.id, correct, answerMode)}
      minQuestionHeight={0}
    />
  );
}

// ─── SENTENCE (vocab + particle category) ──────────────────────────────────
function SentenceSlot({
  card,
  seed,
  onResolved,
}: Omit<ChapterQuizContext, "card" | "member"> & { card: SentenceCard }) {
  const vocabByWord = useCardsStore((st) => st.vocabByWord);
  const vocab = useCardsStore((st) => st.vocab);
  const choices = generateSentenceChoices(card, seed);
  const isParticle = card.category === "particle";
  return (
    <QuizCard
      explainChoice={(choice) => {
        // 조사 빈칸이면 고른 조사의 쓰임, 아니면 고른 오답 단어의 읽기·뜻 (단어 카드에 있을 때)
        if (isParticle) return explainParticleChoice(choice);
        return explainSentenceChoice(vocab, vocabByWord, choice, card.blank);
      }}
      memoKey={`sentence:${card.id}`}
      speak={card.sentence.replace("＿＿＿", card.blank)}
      question={
        <div>
          <div
            className="text-h2 leading-[1.8] font-medium mb-3"
            style={{
              fontFamily: "var(--font-jp-serif)",
              color: "var(--fg)",
              letterSpacing: "-0.01em",
            }}
          >
            {card.sentenceRuby ? (
              <RubyText text={card.sentenceRuby} />
            ) : (
              card.sentence
            )}
          </div>
          <div className="text-caption text-[color:var(--fg-faint)] leading-relaxed break-keep [overflow-wrap:anywhere]">
            {card.translation}
          </div>
        </div>
      }
      subtitle={isParticle ? "빈칸에 들어갈 조사는?" : "빈칸에 들어갈 말은?"}
      input={{
        mode: "choice",
        choices: choices.choices,
        correct: choices.correct,
        choiceFontFamily: "var(--font-jp-sans)",
      }}
      back={<SentenceFilled card={card} />}
      onResolved={(correct) =>
        onResolved("sentence", card.id, correct, "choice")
      }
      minQuestionHeight={0}
    />
  );
}

// ─── GRAMMAR (pattern + particle_contrast) ─────────────────────────────────
function GrammarSlot({
  card,
  seed,
  onResolved,
}: Omit<ChapterQuizContext, "card" | "member"> & { card: GrammarCard }) {
  const allGrammar = useCardsStore((st) => st.grammar);
  const allVocab = useCardsStore((st) => st.vocab);
  const quizIndex = Math.abs(seed) % card.quizzes.length;
  const quiz = card.quizzes[quizIndex];
  const { correct, choices } = generateGrammarQuizChoices(quiz, seed);
  const sentenceSrc = quiz.sentenceRuby ?? quiz.sentence;
  const subtypedId =
    card.type === "pattern" ? `pattern:${card.id}` : `particle:${card.id}`;

  return (
    <QuizCard
      memoKey={`grammar:${subtypedId}`}
      back={
        <GrammarQuizBack
          card={card}
          filledBack={sentenceSrc.replace("＿＿＿", `[[${correct}]]`)}
          translation={quiz.translation}
        />
      }
      explainChoice={(choice) => explainGrammarChoice(allGrammar, card, choice, allVocab, correct)}
      speak={sentenceSrc.replace("＿＿＿", `[[${correct}]]`)}
      question={
        <div>
          <div
            className="text-[19px] leading-[1.85] font-medium mb-3"
            style={{
              fontFamily: "var(--font-jp-serif)",
              color: "var(--fg)",
              letterSpacing: "-0.01em",
            }}
          >
            <RubyText text={sentenceSrc} />
          </div>
          <div className="text-caption text-[color:var(--fg-faint)] leading-relaxed break-keep [overflow-wrap:anywhere]">
            {quiz.translation}
          </div>
        </div>
      }
      subtitle="빈칸에 들어갈 말은?"
      input={{
        mode: "choice",
        choices,
        correct,
        choiceFontFamily: "var(--font-jp-sans)",
      }}
      onResolved={(wasCorrect) =>
        onResolved("grammar", subtypedId, wasCorrect, "choice")
      }
      minQuestionHeight={180}
    />
  );
}

