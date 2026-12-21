"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TypingInput } from "./TypingInput";
import { SpeakButton } from "./SpeakButton";
import { UndoMisTap } from "./UndoMisTap";
import { MixedScript } from "./MixedScript";
import { fitFontSize } from "@/lib/fit-text";
import { normalizeJapanese, matchesAnyAnswer } from "@/lib/normalize";
import { closestAnswer, diffAgainst } from "@/lib/diff";
import { markAnswered, markShown } from "@/lib/srs";

const KEYBOARD_GRACE_MS = 250;

/**
 * Shared typed-challenge UI used by both ConjugationCard (verb 活用) and
 * AdjectiveCard (形容詞 활용). Handles input, correctness, feedback block
 * visuals, and Space/Enter-to-advance keyboard flow. The calling adapter
 * computes `acceptableAnswers` and supplies category/form/group labels.
 */
export interface TypedChallengeCardProps {
  acceptableAnswers: string[];
  categoryLabel: string;
  formLabelKo: string;
  formLabelJp: string;
  hero: React.ReactNode;
  heroFontSizePx: number;
  /**
   * Plain text of `hero` (no ruby markup). When given, the hero shrinks so the
   * whole word fits on one line — 96px × 間違える is wider than a phone.
   */
  heroText?: string;
  groupLabelKo: string;
  groupLabelJp: string;
  /** 정답 공개 때만 보이는 원형의 한국어 뜻. */
  meaningKo?: string;
  /** 틀린 입력이 다른 활용형이면 그 이름(「て형」) — 무엇을 헷갈렸는지 짚어 준다. */
  identifyWrong?: (input: string) => string | null;
  /** 틀렸을 때 보여 줄 만드는 법 한 줄(「る를 떼고 + て」). */
  rule?: string;
  onResolved: (wasCorrect: boolean) => void;
}

export function TypedChallengeCard({
  acceptableAnswers,
  categoryLabel,
  formLabelKo,
  formLabelJp,
  hero,
  heroFontSizePx,
  heroText,
  groupLabelKo,
  groupLabelJp,
  meaningKo,
  identifyWrong,
  rule,
  onResolved,
}: TypedChallengeCardProps) {
  const [result, setResult] = useState<"correct" | "wrong" | null>(null);
  const [disabled, setDisabled] = useState(false);
  const [userAnswer, setUserAnswer] = useState<string | null>(null);
  const [hinted, setHinted] = useState(false);
  const resolvedAtRef = useRef(0);

  const handleSubmit = useCallback(
    (value: string) => {
      if (disabled) return;
      const isCorrect = matchesAnyAnswer(
        value,
        acceptableAnswers,
        normalizeJapanese,
      );
      setUserAnswer(value);
      setResult(isCorrect ? "correct" : "wrong");
      setDisabled(true);
      resolvedAtRef.current = Date.now();
      markAnswered("typed");
    },
    [disabled, acceptableAnswers],
  );

  const handleNext = useCallback(() => {
    if (result === null) return;
    // Assisted answers never promote the card: report them as a miss.
    onResolved(result === "correct" && !hinted);
    setHinted(false);
    markShown();
    setResult(null);
    setDisabled(false);
    setUserAnswer(null);
  }, [result, hinted, onResolved]);

  // 틀린 답 되돌리기 — onResolved 전이라 기록된 것이 없다 (UndoMisTap 참고). hinted는 유지.
  const undoWrong = useCallback(() => {
    if (result !== "wrong") return;
    markShown();
    setResult(null);
    setDisabled(false);
    setUserAnswer(null);
  }, [result]);

  useEffect(() => markShown(), []);

  // 답한 순간 「次へ」이 화면 밖이면 보이는 데까지만 내린다 — 정답 면이 길면(큰 글씨 375px)
  // 버튼이 첫 화면 아래로 밀린다. 보이면 "nearest"는 아무것도 안 한다 (QuizCard와 같은 규칙).
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (result !== null) nextRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [result]);

  useEffect(() => {
    return () => {
      setResult(null);
      setDisabled(false);
      setUserAnswer(null);
    };
  }, []);

  // Space/Enter to advance. Inline grace check mirrors QuizCard so we don't
  // rely on event-loop timing to swallow the Enter that submitted a typed
  // answer.
  useEffect(() => {
    if (!disabled || result === null) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      // 포커스된 버튼(되돌리기·次へ)은 제 클릭으로, 입력란은 글자로 처리한다.
      if ((e.target as HTMLElement).closest?.("button,a,textarea,select,[contenteditable],input:not(:disabled)")) return;
      if (Date.now() - resolvedAtRef.current < KEYBOARD_GRACE_MS) return;
      e.preventDefault();
      handleNext();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [disabled, result, handleNext]);

  const primaryAnswer = acceptableAnswers[0] ?? "";
  const wrongFormLabel =
    result === "wrong" && userAnswer && identifyWrong ? identifyWrong(userAnswer) : null;
  // Diff only makes sense on kana forms (input is normalized to hiragana).
  const kanaAnswers = acceptableAnswers.filter((x) => /^[ぁ-ゟ゠-ヿー]+$/.test(x));
  const diffTarget =
    userAnswer && kanaAnswers.length > 0
      ? closestAnswer(userAnswer, kanaAnswers)
      : null;
  const renderDiff = (target: string) =>
    diffAgainst(userAnswer ?? "", target).map((d, i) => (
      <span
        key={i}
        style={
          d.ok
            ? undefined
            : {
                color: "var(--accent-korean)",
                textDecoration: "underline",
                textUnderlineOffset: 6,
              }
        }
      >
        {d.ch}
      </span>
    ));
  // Kana form first: one definite reading for TTS (never rendered before answering).
  const speakText = kanaAnswers[0] ?? primaryAnswer;
  const otherAnswers = acceptableAnswers.filter((x) => x !== primaryAnswer);

  return (
    <div className="flex flex-col gap-8">
      <div
        className="text-label text-[color:var(--fg-faint)] tracking-caption font-medium"
        style={{ fontFamily: "var(--font-kr-sans)" }}
      >
        {categoryLabel} · <MixedScript text={formLabelKo} />으로
      </div>

      <div className="text-center" style={{ containerType: "inline-size" }}>
        <div
          className="leading-none font-semibold"
          style={{
            fontFamily: "var(--font-jp-serif)",
            // 고정 크기면 322px 폭(페이지 확대)에서 変わる부터 두 줄로 쪼개졌다 (lib/fit-text).
            fontSize: heroText ? fitFontSize(heroFontSizePx, heroText) : `${heroFontSizePx}px`,
            letterSpacing: "-0.02em",
            color: "var(--fg)",
          }}
        >
          {hero}
        </div>
        <div className="mt-3 text-caption text-[color:var(--fg-faint)]">
          <span style={{ fontFamily: "var(--font-kr-sans)" }}>
            {groupLabelKo}
          </span>
          <span className="mx-1.5">·</span>
          <span style={{ fontFamily: "var(--font-jp-sans)" }}>
            {groupLabelJp}
          </span>
        </div>
      </div>

      <TypingInput
        ariaLabel="活用形 입력"
        lang="ja"
        disabled={disabled}
        onSubmit={handleSubmit}
        hintAnswer={kanaAnswers[0] ?? primaryAnswer}
        onHintUsed={() => setHinted(true)}
        ruleHint={rule}
      />

        {result === "wrong" && (
          <div
            key="feedback"
            className="anim-fade-in flex flex-col gap-3 pt-3 border-t border-[color:var(--line)]"
          >
            {userAnswer !== null && (
              <div
                className="text-caption text-[color:var(--fg-faint)]"
                style={{ fontFamily: "var(--font-jp-sans)" }}
              >
                입력:{" "}
                <span
                  className="text-[color:var(--accent-korean)]"
                  style={{ fontFamily: "var(--font-jp-sans)" }}
                >
                  {userAnswer}
                </span>
                {wrongFormLabel && (
                  <span style={{ fontFamily: "var(--font-kr-sans)" }}>
                    {" "}— {wrongFormLabel}이에요
                  </span>
                )}
              </div>
            )}
            <div
              className="text-[32px] leading-tight font-semibold"
              style={{
                fontFamily: "var(--font-jp-serif)",
                color: "var(--fg)",
                letterSpacing: "-0.01em",
              }}
            >
              {diffTarget === primaryAnswer ? renderDiff(primaryAnswer) : primaryAnswer}
            </div>
            {meaningKo && <div className="text-small text-[color:var(--fg-soft)]">{meaningKo}</div>}
            {(otherAnswers.length > 0 || diffTarget) && (
              <div
                className="text-caption text-[color:var(--fg-faint)]"
                style={{ fontFamily: "var(--font-jp-sans)" }}
              >
                {diffTarget && diffTarget !== primaryAnswer
                  ? renderDiff(diffTarget)
                  : otherAnswers.join(" · ")}
                {diffTarget && diffTarget !== primaryAnswer && otherAnswers.length > 1
                  ? " · " + otherAnswers.filter((x) => x !== diffTarget).join(" · ")
                  : ""}
              </div>
            )}
            <div className="text-caption text-[color:var(--fg-soft)] tracking-wide">
              <span style={{ fontFamily: "var(--font-jp-sans)" }}>─ </span>
              <span style={{ fontFamily: "var(--font-kr-sans)" }}>
                {groupLabelKo}
              </span>
              <span className="mx-1">·</span>
              <span style={{ fontFamily: "var(--font-jp-sans)" }}>
                {groupLabelJp} · {formLabelJp} ─
              </span>
            </div>
            {rule && (
              <div className="text-caption text-[color:var(--fg-soft)]" style={{ fontFamily: "var(--font-kr-sans)" }}>
                <span className="text-[color:var(--fg-faint)]">만드는 법 · </span>
                <MixedScript text={rule} />
              </div>
            )}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3">
            <UndoMisTap onUndo={undoWrong} className="" />
            <div className="ml-auto flex items-center gap-1">
            {speakText && <SpeakButton text={speakText} />}
            <button
              ref={nextRef}
              onClick={handleNext}
              className="scroll-mb-[calc(var(--safe-bottom)+1rem)] px-4 py-2 text-caption tracking-tab text-[color:var(--fg-soft)] border border-[color:var(--line)] rounded-sm hover:bg-[color:var(--bg-deep)] transition-colors"
              style={{ minHeight: 44 }}
            >
              次へ
            </button>
            </div>
            </div>
          </div>
        )}

        {result === "correct" && (
          <div
            key="correct"
            className="anim-pop-in flex items-center justify-between gap-3"
            style={{ "--pop-from": 0.9 } as React.CSSProperties}
            aria-live="polite"
          >
            <div className="inline-flex items-center gap-2 text-[color:var(--accent-progress-text)] font-medium">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M5 13l4 4L19 7"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span style={{ fontFamily: "var(--font-jp-sans)" }}>
                {primaryAnswer}
              </span>
              {meaningKo && (
                <span className="text-small text-[color:var(--fg-soft)] font-normal">{meaningKo}</span>
              )}
            </div>
            <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-1">
              {speakText && <SpeakButton text={speakText} />}
              <button
                ref={nextRef}
                onClick={handleNext}
                className="scroll-mb-[calc(var(--safe-bottom)+1rem)] px-4 py-2 text-caption tracking-tab text-[color:var(--fg-soft)] border border-[color:var(--line)] rounded-sm hover:bg-[color:var(--bg-deep)] transition-colors"
                style={{ minHeight: 44 }}
              >
                次へ
              </button>
            </div>
            </div>
          </div>
        )}
    </div>
  );
}

