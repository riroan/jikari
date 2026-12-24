"use client";

import { toKana } from "wanakana";
import { useCallback, useEffect, useRef, useState } from "react";
import { buildHint, MAX_HINT_LEVEL } from "@/lib/hint";
import { MixedScript } from "./MixedScript";

/**
 * Typing input for active recall.
 *
 * IME safety:
 *   - Swallows Enter while composition is active (iOS Safari · Android Chrome).
 *   - Backs up `isComposing` check with keyCode 229 sentinel (legacy Android).
 *   - Never auto-submits on composition end — always requires explicit Enter.
 *
 * Empty guard: `trim().length === 0` disables submit button and ignores Enter.
 *
 * Accessibility:
 *   - 44×44 tap target floor via min-height.
 *   - Visible focus ring (outline, survives CSS resets).
 *   - `aria-label` required from caller.
 *
 * Visual (DESIGN.md § 6):
 *   - No box-shadow, no border-radius beyond 2px.
 *   - Bottom-border only. Focus darkens the border.
 *   - Noto Sans JP for Japanese, Pretendard for Korean (caller chooses via `lang`).
 */

export interface TypingInputProps {
  ariaLabel: string;
  placeholder?: string;
  /** Affects IME hints + font family. 'ja' opens Japanese IME, 'ko' opens Korean. */
  lang: "ja" | "ko";
  disabled?: boolean;
  autoFocus?: boolean;
  onSubmit: (value: string) => void;
  /** Enables the 힌트 button. Typed answer to reveal progressively. */
  hintAnswer?: string | null;
  /** Fired on the first hint tap (answer becomes "assisted"). */
  onHintUsed?: () => void;
  /**
   * 글자 힌트 전에 먼저 보여 줄 「만드는 법」(활용 퀴즈). 있으면 힌트 첫 단계가 이것이고,
   * 그다음부터 글자를 연다 — 규칙으로 스스로 만들어 볼 기회를 먼저 준다.
   */
  ruleHint?: string;
}

export function TypingInput({
  ariaLabel,
  placeholder,
  lang,
  disabled = false,
  autoFocus = true,
  onSubmit,
  hintAnswer,
  onHintUsed,
  ruleHint,
}: TypingInputProps) {
  const [value, setValue] = useState("");
  const [hintLevel, setHintLevel] = useState(0);
  const ruleSteps = ruleHint ? 1 : 0;
  const maxHint = MAX_HINT_LEVEL + ruleSteps;
  const composingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const groupRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (autoFocus && inputRef.current && !disabled) {
      // Defer focus to next tick so AnimatePresence mount transitions finish.
      const id = requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => cancelAnimationFrame(id);
    }
  }, [autoFocus, disabled]);

  // iOS soft keyboard covers the input. Re-scroll into view when the visual
  // viewport shrinks (keyboard shows) or on focus (handles keyboard-already-open case).
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;

    const scrollToInput = () => {
      if (document.activeElement === input) {
        // Center the input + submit button together so 확인 stays above the keyboard.
        (groupRef.current ?? input).scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };
    const handleFocus = () => {
      window.setTimeout(scrollToInput, 300);
    };

    const vv = window.visualViewport;
    vv?.addEventListener("resize", scrollToInput);
    input.addEventListener("focus", handleFocus);
    return () => {
      vv?.removeEventListener("resize", scrollToInput);
      input.removeEventListener("focus", handleFocus);
    };
  }, []);

  // Clear input when the card rotates (disabled toggles false → true → false).
  // Caller remounts us for a new card normally, but if they reuse us, reset on disable → enable transition.
  const prevDisabledRef = useRef(disabled);
  useEffect(() => {
    if (prevDisabledRef.current && !disabled) {
      setValue("");
      setHintLevel(0);
    }
    prevDisabledRef.current = disabled;
  }, [disabled]);

  const canSubmit = !disabled && value.trim().length > 0;

  const submit = useCallback(() => {
    if (!canSubmit) return;
    onSubmit(lang === "ja" ? toKana(value) : value);
  }, [canSubmit, onSubmit, value, lang]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== "Enter") return;
      // Primary guard: native composition flag (all modern browsers).
      // Backup: keyCode 229 (legacy Android, older IMEs).
      if (e.nativeEvent.isComposing || composingRef.current || e.keyCode === 229) {
        return;
      }
      e.preventDefault();
      submit();
    },
    [submit],
  );

  const fontFamily =
    lang === "ja" ? "var(--font-jp-sans)" : "var(--font-kr-sans)";

  return (
    <div
      ref={groupRef}
      style={{ scrollMarginBottom: "calc(var(--safe-bottom) + 16px)" }}
    >
      <div
        className="mb-2 text-tiny tracking-label text-[color:var(--fg-faint)]"
        aria-hidden="true"
      >
        {lang === "ja" ? "일본어로 입력" : "한국어로 입력"}
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <input
          ref={inputRef}
          type="text"
          inputMode="text"
          enterKeyHint="done"
          lang={lang}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={disabled}
          value={value}
          placeholder={placeholder}
          onChange={(e) => {
            const el = e.target;
            let v = el.value;
            // Live romaji→kana only for ja, outside IME composition, caret at end
            // (keeps native Japanese keyboard + mid-string edits untouched).
            if (
              lang === "ja" &&
              !composingRef.current &&
              !(e.nativeEvent as InputEvent).isComposing &&
              el.selectionStart === v.length
            ) {
              v = toKana(v, { IMEMode: true });
            }
            setValue(v);
          }}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={() => {
            composingRef.current = false;
          }}
          onKeyDown={handleKeyDown}
          aria-label={ariaLabel}
          className="flex-1 bg-transparent text-h2 text-[color:var(--fg)] px-1 py-3 border-0 border-b border-[color:var(--line)] focus:border-[color:var(--fg)] focus:outline-none disabled:opacity-60"
          style={{
            fontFamily,
            minHeight: 44,
            // Focus ring via outline fallback for users who override border in forced-colors mode.
            outlineOffset: 2,
          }}
        />
        {/* 답한 뒤엔 할 일이 「다음 →」뿐이라 치운다 */}
        {!disabled && (
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className="w-full md:w-auto min-h-[48px] px-6 text-small font-semibold rounded-sm bg-[color:var(--fg)] text-[color:var(--bg)] active:opacity-80 transition-opacity border border-[color:var(--fg)] disabled:border-[color:var(--line)] disabled:bg-[color:var(--bg-deep)] disabled:text-[color:var(--fg-faint)] disabled:cursor-not-allowed"
            aria-label="제출"
          >
            확인
          </button>
        )}
      </div>
      {hintAnswer && !disabled && (
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            // Keep focus (and the iOS keyboard) in the input.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (hintLevel === 0) onHintUsed?.();
              setHintLevel((l) => Math.min(maxHint, l + 1));
            }}
            disabled={hintLevel >= maxHint}
            className="px-4 py-2 text-caption tracking-tab text-[color:var(--fg-faint)] border border-[color:var(--line)] rounded-sm hover:bg-[color:var(--bg-deep)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ minHeight: 44 }}
          >
            힌트
          </button>
          <span
            aria-live="polite"
            lang={lang}
            className="text-h2 text-[color:var(--fg-soft)] tracking-widest"
            style={{ fontFamily }}
          >
            {hintLevel > ruleSteps && buildHint(hintAnswer, hintLevel - ruleSteps)}
          </span>
        </div>
      )}
      {hintAnswer && !disabled && ruleHint && hintLevel > 0 && (
        <div className="mt-2 text-caption text-[color:var(--fg-soft)]" style={{ fontFamily: "var(--font-kr-sans)" }}>
          <span className="text-[color:var(--fg-faint)]">만드는 법 · </span>
          <MixedScript text={ruleHint} />
        </div>
      )}
    </div>
  );
}
