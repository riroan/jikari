"use client";

import { JpNote } from "@/components/JpNote";
import { QuizCard } from "@/components/QuizCard";
import { RubyText } from "@/components/Furigana";
import { useCardsStore } from "@/lib/cards-store";
import { generateExpressionChoices, type QuizDirection } from "@/lib/data";
import { interchangeableWith } from "@/lib/expression-interchangeable";
import type { ExpressionCard, Register } from "@/lib/types";

// Shared by /expressions and chapter members (mode "expression").
const REGISTER_MEANING: Record<Register, string> = {
  casual: "반말",
  polite: "정중",
  humble: "경어",
};

const REGISTER_COLOR: Record<Register, string> = {
  casual: "var(--fg-soft)",
  polite: "var(--accent-korean)",
  humble: "var(--accent-progress-text)",
};

// ──────────────────────────────────────────────────────────────
// Quiz front — direction-dependent
// ──────────────────────────────────────────────────────────────

export function ExpressionQuiz({
  card,
  direction,
  seed,
  expected,
  onResolved,
  onKnown,
}: {
  card: ExpressionCard;
  direction: QuizDirection;
  seed: number;
  /** 이 카드를 맞힐 기대 확률 (rating). 선지의 닮은 정도를 조절한다. */
  expected?: number;
  onResolved: (correct: boolean) => void;
  /** 맞힌 뒤 「이미 잘 알아요 · 다시 안 보기」 (QuizCard onKnown) */
  onKnown?: () => void;
}) {
  const choices = generateExpressionChoices(card, direction, seed, expected);
  const expressions = useCardsStore((st) => st.expressions);

  return (
    <QuizCard
      memoKey={`expression:${card.id}`}
      speak={card.ruby ?? card.expression_jp}
      question={
        direction === "recall" ? (
          <RecallQuestion card={card} />
        ) : (
          <RecognitionQuestion card={card} />
        )
      }
      subtitle={direction === "recall" ? "어떤 표현?" : "어떤 뜻?"}
      explainChoice={(choice) => {
        // 고른 오답이 실제로 어떤 표현인지: 표현 선지면 그 뜻, 뜻 선지면 그 표현.
        const other = expressions.find(
          (e) => e.id !== card.id && (direction === "recall" ? (e.ruby ?? e.expression_jp) === choice : e.translation_ko === choice),
        );
        if (!other) return null;
        // 상황→표현 방향은 그 표현을 쓰는 상황까지 — 뜻만으론 왜 여기 안 맞는지 모른다
        return direction === "recall" ? (
          <>
            {other.translation_ko}
            <span className="text-[color:var(--fg-faint)]"> · {other.situation_ko}</span>
          </>
        ) : (
          <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }} className="text-[color:var(--fg)]">
            {other.expression_jp}
          </span>
        );
      }}
      input={{
        mode: "choice",
        choices: choices.choices,
        correct: choices.correct,
        // Recognition choices are Korean meanings → Pretendard (default, not jp-sans).
        choiceFontFamily:
          direction === "recall" ? "var(--font-jp-sans)" : "inherit",
      }}
      back={<ExpressionBack card={card} />}
      onResolved={onResolved}
      onKnown={onKnown}
      minQuestionHeight={0}
    />
  );
}

function RecallQuestion({ card }: { card: ExpressionCard }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-tiny text-[color:var(--fg-faint)] tracking-[0.18em] font-medium uppercase">
        SITUATION
      </div>
      <div
        className="text-body font-medium text-[color:var(--fg)] leading-snug"
        style={{ fontFamily: "var(--font-jp-sans), inherit" }}
      >
        {/* Korean situation prompt — use Pretendard default, not jp-sans. */}
        <span className="break-keep [overflow-wrap:anywhere]" style={{ fontFamily: "inherit" }}>{card.situation_ko}</span>
      </div>
    </div>
  );
}

function RecognitionQuestion({ card }: { card: ExpressionCard }) {
  const src = card.ruby ?? card.expression_jp;
  return (
    <div
      className="text-h2 leading-[1.6] font-medium"
      style={{
        fontFamily: "var(--font-jp-serif)",
        color: "var(--fg)",
        letterSpacing: "-0.01em",
      }}
    >
      <RubyText text={src} />
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// Back / Study body — shared hierarchy:
//   표현(32px serif)+register ≫ 뜻(17px body) ≫ 상황(11px label + 13px faint) ≫ note(12px caption)
// ──────────────────────────────────────────────────────────────

export function ExpressionBack({ card }: { card: ExpressionCard }) {
  const src = card.ruby ?? card.expression_jp;
  const expressionById = useCardsStore((s) => s.expressionById);
  // 같은 상황에 통하는 다른 표현 (원어민 검수 묶음, 뜻은 다를 수 있음) — 한 상황에 말 하나만 외우지 않게.
  const others = interchangeableWith(card.id)
    .map((id) => expressionById.get(id))
    .filter((e): e is ExpressionCard => !!e)
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div
          className="text-h2 leading-[1.6] font-medium"
          style={{
            fontFamily: "var(--font-jp-serif)",
            color: "var(--fg)",
            letterSpacing: "-0.01em",
          }}
        >
          <RubyText text={src} />
        </div>
        <RegisterPill register={card.register} />
      </div>

      <div
        data-answer
        className="text-body font-medium text-[color:var(--fg)] leading-snug break-keep [overflow-wrap:anywhere]"
      >
        {card.translation_ko}
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-tiny text-[color:var(--fg-faint)] tracking-[0.18em] uppercase font-medium">
          SITUATION
        </span>
        <span className="text-caption text-[color:var(--fg-soft)] leading-relaxed break-keep [overflow-wrap:anywhere]">
          {card.situation_ko}
        </span>
      </div>

      {others.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-tiny text-[color:var(--fg-faint)] tracking-label font-medium">
            같은 상황에서 이런 말도 써요
          </span>
          {others.map((e) => (
            <span key={e.id} className="text-caption text-[color:var(--fg-soft)] leading-relaxed break-keep [overflow-wrap:anywhere]">
              <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
                <RubyText text={e.ruby ?? e.expression_jp} />
              </span>{" "}
              · {e.translation_ko}
            </span>
          ))}
        </div>
      )}

      {card.note_ko && (
        <p className="text-[12px] text-[color:var(--fg-faint)] leading-relaxed border-t border-[color:var(--line)] pt-3 break-keep [overflow-wrap:anywhere]">
          <JpNote text={card.note_ko} />
        </p>
      )}
    </div>
  );
}

function RegisterPill({ register }: { register: Register }) {
  const color = REGISTER_COLOR[register];
  return (
    <span
      className="shrink-0 inline-flex items-center gap-1 text-[10px] tracking-wider font-medium uppercase px-1.5 py-0.5 rounded-sm border"
      style={{
        color,
        // 60% border (was 40%): 10px badge + 4.5:1 AA target was borderline
        // in light mode against paper. Higher mix is safer in both palettes.
        borderColor: `color-mix(in srgb, ${color} 60%, transparent)`,
      }}
    >
      <span>{register}</span>
      <span
        aria-hidden="true"
        className="text-[color:var(--fg-faint)] normal-case tracking-normal"
      >
        ·
      </span>
      <span
        className="text-[color:var(--fg-soft)] normal-case tracking-normal"
      >
        {REGISTER_MEANING[register]}
      </span>
    </span>
  );
}
