"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { AnswerFeedback } from "./AnswerFeedback";
import { RubyText } from "./Furigana";
import { SpeakButton } from "./SpeakButton";
import { TypingInput } from "./TypingInput";
import { UndoMisTap } from "./UndoMisTap";
import { CardNote } from "./CardNote";
import {
  matchesAnyAnswer,
  normalizeJapanese,
  normalizeKorean,
} from "@/lib/normalize";
import { hintAnswer } from "@/lib/hint";
import { markAnswered, markShown } from "@/lib/srs";
import { useMemos } from "@/lib/use-memos";
import type { Example } from "@/lib/examples";
import { useLocalPref } from "@/lib/use-local-pref";
import { LEECH_MISSES, loadReviewLog, missCountOf } from "@/lib/review-log";

/** 설정 "맞히면 자동으로 다음" (이 기기만). 틀린 답은 확인하도록 그대로 기다린다. */
export const AUTO_NEXT_KEY = "jikari-auto-next";
export const AUTO_NEXT_MS = 800;
const isOnOff = (r: string): r is "on" | "off" => r === "on" || r === "off";

/**
 * Common quiz card for all 3 modes.
 *
 * Flow (identical across input modes):
 *   t=0      user answers → selected/disabled set, feedback shown, and the
 *            back face swapped in at once if `back` provided (no fade — the
 *            answer should be readable the instant the choice is made)
 *   wait     user clicks 다음 → / presses Space|Enter to advance
 *
 * Keyboard advance has a 250ms grace period so an Enter held from typed
 * submission does not instantly skip the feedback.
 *
 * Two input modes via discriminated union:
 *   - 'choice': 4-way multiple choice (recognition).
 *   - 'typed':  free text input (active recall). Answer compared against
 *               `acceptableAnswers` after running the language-appropriate
 *               normalizer.
 */

type QuizCardInput =
  | {
      mode: "choice";
      choices: string[];
      correct: string;
      choiceFontFamily?: string;
    }
  | {
      mode: "typed";
      acceptableAnswers: string[];
      /** Determines IME hint + which normalizer runs for comparison. */
      lang: "ja" | "ko";
      placeholder?: string;
    };

export interface QuizCardProps {
  question: React.ReactNode;
  /** Optional secondary info shown below question — label like "音読み" */
  subtitle?: React.ReactNode;
  input: QuizCardInput;
  /** Optional back-face content shown after answering */
  back?: React.ReactNode;
  /** Japanese text to pronounce; the speaker button shows only after answering. */
  speak?: string;
  /** cardKey (`mode:cardId`, same as the misses log): shows / edits the learner's 「내 메모」 after answering. */
  memoKey?: string;
  /** Shown only after a WRONG answer, below the next button (never shifts it). Null/undefined renders nothing. */
  missExample?: Example | null;
  /**
   * 틀린 선지를 골랐을 때 그 선지가 실제로 무엇인지 한 줄로 (예: "읽다 → 読む").
   * 헷갈린 두 항목을 나란히 보여 줘 다음 구별을 돕는다. null이면 표시하지 않는다.
   */
  explainChoice?: (choice: string) => React.ReactNode | null;
  /** Called after feedback, caller advances to next card */
  onResolved: (wasCorrect: boolean, wrongPick?: string) => void;
  /**
   * 맞힌 뒤 「이미 잘 알아요 · 다시 안 보기」 — 페이지가 넘길 때만 (새 카드·낮은 상자, 선택형).
   * 누르면 onResolved 대신 이것을 부르고 다음으로 넘어간다: 페이지는 markKnown + 세션 정답 기록만 하고
   * review()는 하지 않는다 (review가 쉬는 상자를 덮어쓰지 않게).
   */
  onKnown?: () => void;
  /**
   * Min height (px) reserved for the question block. Default 260.
   * On mobile (<md) the value is capped at 180 so choices stay visible without scrolling.
   */
  minQuestionHeight?: number;
}

const KEYBOARD_GRACE_MS = 250;

export function QuizCard({
  question,
  subtitle,
  input,
  back,
  speak,
  memoKey,
  missExample,
  explainChoice,
  onResolved,
  onKnown,
  minQuestionHeight = 260,
}: QuizCardProps) {
  const memo = useMemos().get(memoKey ?? "");
  const [result, setResult] = useState<"correct" | "wrong" | null>(null);
  const [disabled, setDisabled] = useState(false);
  const [showingBack, setShowingBack] = useState(false);
  // Track what the user did this turn (for feedback display + visual highlight).
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [typedUserAnswer, setTypedUserAnswer] = useState<string | null>(null);
  const [hinted, setHinted] = useState(false);
  // 「내 메모」 입력란이 열려 있는 동안: 자동 넘김을 멈춘다.
  const [noteOpen, setNoteOpen] = useState(false);
  const resolvedAtRef = useRef(0);

  const resetTurn = useCallback(() => {
    setHinted(false);
    setNoteOpen(false);
    markShown();
    setResult(null);
    setDisabled(false);
    setShowingBack(false);
    setSelectedChoice(null);
    setTypedUserAnswer(null);
  }, []);

  const advance = useCallback(() => {
    if (result === null) return;
    // Assisted answers never promote the card: report them as a miss.
    const ok = result === "correct" && !hinted;
    if (result === "wrong" && selectedChoice !== null) onResolved(ok, selectedChoice);
    else onResolved(ok);
    resetTurn();
  }, [result, hinted, selectedChoice, onResolved, resetTurn]);

  // 「이미 잘 알아요」: 이번 답은 review로 기록하지 않고 페이지의 onKnown으로 넘긴다.
  const advanceKnown = useCallback(() => {
    if (result !== "correct" || hinted || !onKnown) return;
    onKnown();
    resetTurn();
  }, [result, hinted, onKnown, resetTurn]);


  const resolve = useCallback(
    (wasCorrect: boolean) => {
      setResult(wasCorrect ? "correct" : "wrong");
      setDisabled(true);
      resolvedAtRef.current = Date.now();
      // 느린 정답은 박스를 유지하도록 기록만 한다 (화면 문구는 없음).
      markAnswered(input.mode);
      if (back) {
        setShowingBack(true);
      }
    },
    [back, input.mode],
  );

  // 틀린 답 되돌리기: 아직 onResolved 전이라 스토어엔 아무것도 쓰이지 않았다 (UndoMisTap 참고).
  // 카드만 답하기 전으로 돌린다. 힌트를 쓴 사실(hinted)은 남겨 되돌려도 승급하지 못하게 한다.
  const undoWrong = useCallback(() => {
    if (result !== "wrong") return;
    setNoteOpen(false);
    markShown();
    setResult(null);
    setDisabled(false);
    setShowingBack(false);
    setSelectedChoice(null);
    setTypedUserAnswer(null);
  }, [result]);

  const handleChoice = useCallback(
    (choice: string) => {
      if (disabled || input.mode !== "choice") return;
      setSelectedChoice(choice);
      resolve(choice === input.correct);
    },
    [disabled, input, resolve],
  );

  // 데스크톱: 1–4 키로 선지를 고른다 (답한 뒤에는 Space/Enter가 다음으로 넘긴다).
  useEffect(() => {
    if (disabled || input.mode !== "choice") return;
    const choices = input.choices;
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > choices.length) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest?.("input,textarea,[contenteditable]")) return;
      e.preventDefault();
      handleChoice(choices[n - 1]);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [disabled, input, handleChoice]);

  const handleTypedSubmit = useCallback(
    (value: string) => {
      if (disabled || input.mode !== "typed") return;
      const normalize =
        input.lang === "ja" ? normalizeJapanese : normalizeKorean;
      const isCorrect = matchesAnyAnswer(
        value,
        input.acceptableAnswers,
        normalize,
      );
      setTypedUserAnswer(value);
      resolve(isCorrect);
    },
    [disabled, input, resolve],
  );

  useEffect(() => markShown(), []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      setResult(null);
      setDisabled(false);
      setShowingBack(false);
      setSelectedChoice(null);
      setTypedUserAnswer(null);
    };
  }, []);

  // 틀렸을 때만 기기 기록을 읽어 이 카드를 몇 번 틀렸는지 센다 (memoKey = cardKey).
  const [leechMisses, setLeechMisses] = useState(0);
  useEffect(() => {
    if (result !== "wrong" || !memoKey) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage는 답한 뒤에만 읽는다
    setLeechMisses(missCountOf(loadReviewLog(), memoKey));
  }, [result, memoKey]);

  // 맞힌 답은 잠깐 보여 준 뒤 자동으로 다음 (설정에서 켰을 때). 정답 면이 있으면 읽을
  // 시간을 두 배로 준다. 힌트를 쓴 답·메모가 있는 카드는 기다린다.
  const [autoNext] = useLocalPref(AUTO_NEXT_KEY, "off", isOnOff);
  useEffect(() => {
    if (autoNext !== "on" || result !== "correct" || hinted || memo || noteOpen) return;
    const t = window.setTimeout(advance, back ? AUTO_NEXT_MS * 2 : AUTO_NEXT_MS);
    return () => window.clearTimeout(t);
  }, [autoNext, result, hinted, back, memo, noteOpen, advance]);

  // Space/Enter to advance once feedback is shown. Grace period swallows the
  // same Enter that submitted a typed answer (key-repeat would otherwise skip).
  useEffect(() => {
    if (!disabled || result === null) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      // 버튼·링크는 제 클릭으로, 입력란(「내 메모」 등)은 글자로 처리한다.
      if ((e.target as HTMLElement).closest?.("button,a,textarea,select,[contenteditable],input:not(:disabled)")) return;
      if (Date.now() - resolvedAtRef.current < KEYBOARD_GRACE_MS) return;
      e.preventDefault();
      advance();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [disabled, result, advance]);

  // 답한 순간 「다음 →」이 화면 밖이면 보이는 데까지만 내린다 (보이면 "nearest"는 아무것도 안 함).
  // 정답 면 일부(획순 줄 등)는 조금 늦게 불러와 버튼을 다시 화면 밖으로 밀므로, 답한 직후
  // 잠깐 동안은 위쪽이 커질 때마다 한 번 더 맞춘다. 그 뒤(메모를 쓰려고 내려 읽는 중 등)는 건드리지 않는다.
  const nextRef = useRef<HTMLButtonElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result === null) return;
    const reveal = () => nextRef.current?.scrollIntoView?.({ block: "nearest" });
    reveal();
    const face = faceRef.current;
    if (!face || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(reveal);
    ro.observe(face);
    const t = window.setTimeout(() => ro.disconnect(), 1500);
    return () => {
      ro.disconnect();
      window.clearTimeout(t);
    };
  }, [result]);

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      <div
        ref={faceRef}
        className="relative min-h-[var(--qc-min-mobile)] md:min-h-[var(--qc-min)]"
        style={
          {
            "--qc-min-mobile": `${Math.min(minQuestionHeight, 180)}px`,
            "--qc-min": `${minQuestionHeight}px`,
          } as React.CSSProperties
        }
      >
        {showingBack && back ? (
          back
        ) : (
          <div>
            <div>{question}</div>
            {subtitle && (
              <div className="mt-3 text-xs text-[color:var(--fg-faint)] tracking-label font-medium">
                {subtitle}
              </div>
            )}
          </div>
        )}
      </div>

      {input.mode === "choice" ? (
        <ChoicePanel
          input={input}
          disabled={disabled}
          selected={selectedChoice}
          onChoice={handleChoice}
        />
      ) : (
        <TypedPanel
          input={input}
          disabled={disabled}
          onSubmit={handleTypedSubmit}
          userAnswer={typedUserAnswer}
          result={result}
          hintText={hintAnswer(input.acceptableAnswers, input.lang === "ja" ? speak : undefined)}
          onHintUsed={() => setHinted(true)}
        />
      )}

      <div className="flex items-center justify-between gap-3 min-h-[44px]">
        <div role="status">
          {disabled && result !== null && (
              <div key={result} className="anim-fade-in">
                <AnswerFeedback correct={result === "correct"} />
              </div>
            )}
        </div>
        {disabled && result !== null && (
          <div className="flex items-center gap-1">
            {speak && <SpeakButton text={speak} />}
          <button
            type="button"
            onClick={advance}
            // 정답 면이 길면(가로 모드, 큰 글씨 375px) 이 버튼이 화면 밖으로 밀린다 — 위 effect가 내려 준다.
            // scroll-mb: 화면 바닥(홈 인디케이터)에 붙지 않고 한 줄 위에 멈춘다.
            ref={nextRef}
            className="scroll-mb-[calc(var(--safe-bottom)+1rem)] px-4 py-2 text-caption tracking-tab text-[color:var(--fg-soft)] border border-[color:var(--line)] rounded-sm hover:bg-[color:var(--bg-deep)] transition-colors"
            style={{ minHeight: 44 }}
            aria-label="다음 문제"
          >
            다음 →
          </button>
          </div>
        )}
      </div>

      {disabled && result === "correct" && !hinted && onKnown && input.mode === "choice" && (
        // 되돌리기와 같은 자리·결: 새 카드를 맞혔는데 이미 아는 단어면 반복 없이 쉬게 한다.
        <div className="-mt-4 flex flex-col items-start gap-1">
          <button
            type="button"
            onClick={advanceKnown}
            data-testid="quiz-known"
            className="anim-fade-in inline-flex items-center min-h-[44px] -ml-1 px-1 text-caption text-[color:var(--fg-faint)] hover:text-[color:var(--fg-soft)] underline-offset-4 hover:underline transition-colors"
          >
            이미 잘 알아요 · 다시 안 보기
          </button>
        </div>
      )}
      {disabled && result === "wrong" && (
        // 오답 아래 줄들(되돌리기 · 자주 틀림 · 고른 것)은 한 묶음 — 버튼 줄에 붙이고 서로 같은 간격으로.
        // 되돌리기는 44px 높이라 그 안쪽 여백이 곧 다음 줄과의 틈이 된다.
        <div className="-mt-4 flex flex-col items-start gap-1">
          <UndoMisTap onUndo={undoWrong} className="" />
          {leechMisses >= LEECH_MISSES && (
            // 또 틀린 "자주 틀리는 카드" — 반복보다 연상 메모가 필요하다는 신호
            <p className="anim-fade-in w-full text-caption text-[color:var(--accent-korean)]">
              자주 틀리는 카드예요 ({leechMisses + 1}번째) ·{" "}
              {memo ? (
                <span className="text-[color:var(--fg-soft)]">아래 내 메모를 다시 읽어 보세요</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setNoteOpen(true)}
                  className="hit-44 underline underline-offset-4"
                >
                  메모 남기기
                </button>
              )}
            </p>
          )}
          {explainChoice && (() => {
            // 타이핑 오답도 다른 단어·읽기와 맞으면 그게 무엇인지 짚어 준다.
            const pick = selectedChoice ?? typedUserAnswer?.trim() ?? "";
            const note = pick ? explainChoice(pick) : null;
            return note ? (
              <p data-testid="choice-explain" className="anim-fade-in w-full break-keep [overflow-wrap:anywhere] text-caption text-[color:var(--fg-soft)]">
                {selectedChoice !== null ? "고른 것" : "입력한 것"}: {note}
              </p>
            ) : null;
          })()}
        </div>
      )}
      {disabled && result !== null && ((result === "wrong" && missExample) || memoKey) && (
        // Below the button row, so it can never push the 다음 button. -mt-3: tucked closer than the card gap.
        <div
          className="anim-fade-in -mt-3 flex flex-col gap-2"
          data-testid="quiz-tail"
        >
          {result === "wrong" && missExample && (
            <div className="flex items-center gap-2 pt-3 border-t border-[color:var(--line)]">
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <span
                  lang="ja"
                  className="text-[16px] leading-loose"
                  style={{ fontFamily: "var(--font-jp-sans)", color: "var(--fg)" }}
                >
                  <RubyText text={missExample.ruby} />
                </span>
                <span className="text-small text-[color:var(--fg-soft)]">{missExample.ko}</span>
              </div>
              <SpeakButton text={missExample.plain} />
            </div>
          )}
          {memoKey && (
            <CardNote
              cardKey={memoKey}
              editing={noteOpen}
              onEditingChange={setNoteOpen}
              className={result === "wrong" && missExample ? "" : "pt-1"}
            />
          )}
        </div>
      )}
    </div>
  );
}

function ChoicePanel({
  input,
  disabled,
  selected,
  onChoice,
}: {
  input: Extract<QuizCardInput, { mode: "choice" }>;
  disabled: boolean;
  selected: string | null;
  onChoice: (choice: string) => void;
}) {
  const { choices, correct, choiceFontFamily = "var(--font-jp-sans)" } = input;
  // 데스크톱에서 선지가 모두 짧으면 2×2로 놓아 시선 이동을 줄인다 (긴 문장 선지는 한 줄씩).
  const short = choices.every((c) => c.replace(/\{([^|}]+)\|[^}]+\}/g, "$1").length <= 14);

  return (
    <div
      className={`flex flex-col gap-2 ${short ? "lg:grid lg:grid-cols-2 lg:gap-3" : ""}`}
      style={{ fontFamily: choiceFontFamily }}
    >
      {choices.map((choice, i) => {
        const isSelected = selected === choice;
        const isCorrectChoice = choice === correct;
        const resultLabel = disabled
          ? isCorrectChoice
            ? isSelected ? "선택 · 정답" : "정답"
            : isSelected ? "선택 · 오답" : null
          : null;
        let stateClass =
          "border-[color:var(--line)] hover:bg-[color:var(--bg-deep)]";
        if (disabled && isSelected && isCorrectChoice) {
          stateClass =
            "border-[color:var(--accent-progress)] bg-[color:var(--accent-progress)]/10";
        } else if (disabled && isSelected && !isCorrectChoice) {
          stateClass =
            "border-[color:var(--accent-korean)] bg-[color:var(--accent-korean)]/10";
        } else if (disabled && !isSelected && isCorrectChoice) {
          stateClass =
            "border-[color:var(--accent-progress)] bg-[color:var(--accent-progress)]/5";
        }
        // 선지 스킨(globals.css [data-skin])이 상태별로 다르게 칠하도록.
        const state =
          disabled && isCorrectChoice ? (isSelected ? "correct" : "answer")
          : disabled && isSelected ? "wrong"
          : "idle";
        return (
          <button
            key={choice}
            onClick={() => onChoice(choice)}
            aria-keyshortcuts={i < 9 ? String(i + 1) : undefined}
            disabled={disabled}
            data-state={state}
            className={`quiz-choice flex w-full items-baseline gap-3 text-left px-4 py-3.5 text-body text-[color:var(--fg)] border rounded-sm transition-colors ${stateClass} disabled:cursor-not-allowed`}
          >
            {/* 숫자 키 단축키 표시 — 키보드가 있는 데스크톱에서만 */}
            <span
              aria-hidden
              className="hidden lg:inline text-tiny tabular-nums text-[color:var(--fg-faint)]"
              style={{ fontFamily: "var(--font-kr-sans)" }}
            >
              {i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <RubyText text={choice} />
            </span>
            {resultLabel && (
              <>
                {" "}
                <span className="shrink-0 text-caption text-[color:var(--fg-soft)]">
                  {resultLabel}
                </span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

// Hint trigger: user answered wrong in Japanese-expected mode but typed zero
// Japanese characters (no hiragana/katakana/kanji) and at least one Hangul —
// classic Korean-IME-active-by-mistake symptom.
const HANGUL_RE = /[가-힯ᄀ-ᇿ㄰-㆏]/;
const JP_RE = /[぀-ゟ゠-ヿ一-鿿]/;
function typedInKoreanByMistake(s: string): boolean {
  return !JP_RE.test(s) && HANGUL_RE.test(s);
}

function TypedPanel({
  input,
  disabled,
  onSubmit,
  userAnswer,
  result,
  hintText,
  onHintUsed,
}: {
  input: Extract<QuizCardInput, { mode: "typed" }>;
  disabled: boolean;
  onSubmit: (value: string) => void;
  userAnswer: string | null;
  result: "correct" | "wrong" | null;
  hintText: string | null;
  onHintUsed: () => void;
}) {
  const ariaLabel = input.lang === "ja" ? "読み入력" : "뜻 입력";
  const showImeHint =
    disabled &&
    result === "wrong" &&
    userAnswer !== null &&
    input.lang === "ja" &&
    typedInKoreanByMistake(userAnswer);
  const answerFontFamily =
    input.lang === "ja" ? "var(--font-jp-sans)" : "var(--font-kr-sans)";
  const canonicalAnswer = input.acceptableAnswers[0];
  return (
    <div className="flex flex-col gap-3">
      <TypingInput
        ariaLabel={ariaLabel}
        placeholder={input.placeholder}
        lang={input.lang}
        disabled={disabled}
        onSubmit={onSubmit}
        hintAnswer={hintText}
        onHintUsed={onHintUsed}
      />
      {disabled && result === "wrong" && userAnswer !== null && (
        <div className="flex flex-col gap-1 text-caption text-[color:var(--fg-faint)]">
          <div>
            입력:{" "}
            <span
              className="text-[color:var(--accent-korean)]"
              style={{ fontFamily: answerFontFamily }}
            >
              {userAnswer}
            </span>
          </div>
          {canonicalAnswer && (
            <div>
              정답:{" "}
              <span
                className="text-[color:var(--accent-progress-text)]"
                style={{ fontFamily: answerFontFamily }}
              >
                {canonicalAnswer}
              </span>
            </div>
          )}
          {showImeHint && (
            <div className="text-[color:var(--accent-korean)]">
              한국어로 입력하셨나요? 日本語 키보드로 전환해 주세요.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
