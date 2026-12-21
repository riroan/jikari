"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRecognizer } from "@/lib/use-recognizer";
import { useCardsStore } from "@/lib/cards-store";
import { dictationReading } from "@/lib/dictation";
import { interchangeableWith } from "@/lib/expression-interchangeable";
import { RubyText } from "./Furigana";
import { JpNote } from "./JpNote";
import { SpeakButton } from "./SpeakButton";
import { UndoMisTap } from "./UndoMisTap";
import { CardNote } from "./CardNote";
import { judgeSpeech, type SpeechJudgement } from "@/lib/speaking";
import { acceptableForms } from "@/lib/write-grade";
import type { ExpressionCard } from "@/lib/types";

type Phase = "idle" | "listening" | "heard" | "revealed";

const ghost =
  "inline-flex items-center justify-center px-4 text-caption tracking-tab text-[color:var(--fg-soft)] border border-[color:var(--line)] rounded-sm hover:bg-[color:var(--bg-deep)] transition-colors";

/** 말하기 한 문제: 뜻을 보고 일본어로 말하기 → 인식 결과 비교 → 정답 공개. 기록은 호출하는 쪽 몫. */
export function SpeakingCard({
  card,
  reading,
  timeLimit,
  memoKey,
  onResolved,
}: {
  card: ExpressionCard;
  reading: string;
  /** 순발력 연습: 이 초 안에 마이크를 누르거나 직접 확인하지 않으면 오답으로 공개. */
  timeLimit?: number;
  /** 「내 메모」 cardKey (`mode:cardId`) — 정답을 연 뒤에만 보인다. */
  memoKey?: string;
  /** heard: 음성 인식이 맞다고 확인한 정답 (스스로 표시한 것은 false). */
  onResolved: (ok: boolean, heard: boolean) => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [left, setLeft] = useState(timeLimit ?? 0);
  const [tried, setTried] = useState(false);
  const ticking = !!timeLimit && !tried && phase === "idle";
  const [judge, setJudge] = useState<SpeechJudgement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [heardOk, setHeardOk] = useState(false);
  // 「건너뛰기」·「정답 보기」를 눌러 연 오답 (시간 초과는 아니다) — 이때만 되돌리기를 준다.
  const [tappedMiss, setTappedMiss] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const rec = useRecognizer();
  const ctor = rec.supported;
  const text = card.expression_jp;
  const forms = useMemo(() => acceptableForms(card.ruby ?? card.expression_jp), [card.ruby, card.expression_jp]);
  // 같은 상황에 그대로 통하는 다른 표현(원어민 검수 묶음)으로 말해도 정답.
  const [altHit, setAltHit] = useState<string | null>(null);
  const expressionById = useCardsStore((s) => s.expressionById);
  const others = useMemo(
    () =>
      interchangeableWith(card.id).flatMap((id) => {
        const c = expressionById.get(id);
        const r = c && dictationReading(c.ruby ?? c.expression_jp);
        return c && r ? [{ text: c.expression_jp, markup: c.ruby ?? c.expression_jp, ko: c.translation_ko, reading: r, forms: acceptableForms(c.ruby ?? c.expression_jp) }] : [];
      }),
    [card.id, expressionById],
  );

  const kill = rec.stop;
  // 제한 시간은 "말하기 시작"까지만 잰다 — 마이크를 누른 뒤에는 멈춘다.
  useEffect(() => {
    if (!ticking) return;
    const t = setTimeout(() => {
      setLeft(left - 1);
      if (left <= 1) {
        setOk(false);
        setPhase("revealed");
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [ticking, left]);
  useEffect(() => {
    if (phase === "revealed") nextRef.current?.focus();
  }, [phase]);

  const start = () => {
    if (!ctor) return;
    setTried(true);
    setNotice(null);
    setPhase("listening");
    rec.listen(
      (alts) => {
        let j = judgeSpeech(alts, reading, text, forms);
        const hit = j.tier === "exact" ? undefined : others.find((o) => judgeSpeech(alts, o.reading, o.text, o.forms).tier === "exact");
        if (hit) j = judgeSpeech(alts, hit.reading, hit.text, hit.forms);
        setAltHit(hit?.text ?? null);
        setJudge(j);
        setNotice(null);
        if (j.tier === "exact") {
          setOk(true);
          setHeardOk(true);
          setPhase("revealed");
        } else setPhase("heard");
      },
      (message) => {
        setNotice(message);
        setPhase("idle");
      },
    );
  };

  const stop = () => {
    kill();
    setNotice(null);
    setPhase("idle");
  };
  const reveal = (good: boolean, heard = false) => {
    kill();
    setOk(good);
    setHeardOk(good && heard);
    setTappedMiss(!good);
    setPhase("revealed");
  };
  // 잘못 누른 「건너뛰기」 되돌리기 — 기록은 「다음 →」(onResolved) 때만이라 되돌릴 것이 없다.
  // 제한 시간은 다시 재지 않는다 (tried) — 정답을 본 뒤 시간을 새로 얻는 길이 되지 않게.
  const undoMiss = () => {
    setTappedMiss(false);
    setTried(true);
    setJudge(null);
    setAltHit(null);
    setNotice(null);
    setPhase("idle");
  };

  const status =
    phase === "listening"
      ? "듣고 있어요…"
      : phase === "heard" && judge
        ? judge.tier === "close"
          ? "거의 맞아요"
          : "다시 말해 볼까요?"
        : phase === "revealed" && judge?.tier === "exact"
          ? altHit
            ? "그 말도 통해요"
            : "정확해요"
          : phase === "revealed" && !!timeLimit && left === 0
            ? "시간 초과"
            : (notice ?? "");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-caption tracking-label text-[color:var(--fg-faint)]">일본어로 말해 보세요</p>
        <p data-testid="speak-meaning" className="text-h2 leading-snug font-medium break-keep [overflow-wrap:anywhere]" style={{ fontFamily: "var(--font-kr-sans)", color: "var(--fg)" }}>
          {card.translation_ko}
        </p>
        {card.situation_ko && (
          <p className="text-small text-[color:var(--fg-faint)] break-keep [overflow-wrap:anywhere]" style={{ fontFamily: "var(--font-kr-sans)" }}>
            {card.situation_ko}
          </p>
        )}
      </div>

      {phase !== "revealed" && (
        <div className="flex flex-col gap-4">
          {ticking && (
            <div className="flex flex-col gap-1">
              <div className="h-px bg-[color:var(--line)]">
                <div
                  className="h-px bg-[color:var(--accent-korean)] transition-[width] duration-1000 ease-linear"
                  style={{ width: `${(left / (timeLimit ?? 1)) * 100}%` }}
                />
              </div>
              <p className="text-tiny tabular-nums tracking-wide text-[color:var(--fg-faint)]">
                {left}초 안에 말하기 시작
              </p>
            </div>
          )}
          {ctor ? (
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={phase === "listening" ? stop : start}
                aria-pressed={phase === "listening"}
                aria-label="말하기"
                className="speak-mic inline-flex items-center justify-center rounded-full border border-[color:var(--fg)] text-[color:var(--fg)] hover:bg-[color:var(--bg-deep)] transition-colors"
                data-listening={phase === "listening"}
                style={{ width: 56, height: 56 }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              <span className="text-body text-[color:var(--fg-soft)]">
                {phase === "listening" ? "" : phase === "heard" ? "" : "눌러서 말하기"}
              </span>
            </div>
          ) : (
            <p className="text-small text-[color:var(--fg-faint)]">
              이 브라우저는 음성 인식을 지원하지 않아요. 소리 내어 말한 뒤 직접 확인해 주세요.
            </p>
          )}

          <p role="status" aria-live="polite" className="min-h-[1.5em] text-small text-[color:var(--fg-soft)]">
            {status}
          </p>

          {phase === "heard" && judge && (
            <div className="flex flex-col gap-1 text-caption text-[color:var(--fg-faint)]">
              <div>
                들린 말:{" "}
                <span lang="ja" className="text-[color:var(--accent-korean)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                  {judge.heard || "—"}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {ctor && phase === "heard" && (
              <button type="button" onClick={start} className={ghost} style={{ minHeight: 44 }}>
                다시 말하기
              </button>
            )}
            {ctor && phase === "idle" && notice && (
              <button type="button" onClick={start} className={ghost} style={{ minHeight: 44 }}>
                다시 말하기
              </button>
            )}
            {(!ctor || notice || phase === "heard") && (
              <button type="button" onClick={() => reveal(true)} className={ghost} style={{ minHeight: 44 }}>
                말했다고 표시
              </button>
            )}
            {phase === "heard" && judge?.tier === "close" && (
              <button type="button" onClick={() => reveal(true, true)} className={ghost} style={{ minHeight: 44 }}>
                이 정도면 OK
              </button>
            )}
            <button type="button" onClick={() => reveal(false)} className={ghost} style={{ minHeight: 44 }}>
              {phase === "heard" ? "정답 보기" : "건너뛰기"}
            </button>
          </div>
        </div>
      )}

      {phase === "revealed" && (
        <div className="flex flex-col gap-4 pt-4 border-t border-[color:var(--line)]">
          <p role="status" aria-live="polite" className="text-small text-[color:var(--fg-soft)]">
            {status}
          </p>
          <div
            className="text-h2 leading-[1.8] font-medium"
            lang="ja"
            style={{ fontFamily: "var(--font-jp-serif)", color: "var(--fg)" }}
          >
            <RubyText text={card.ruby ?? card.expression_jp} />
          </div>
          {card.note_ko && (
            <p className="text-caption text-[color:var(--fg-faint)] leading-relaxed break-keep [overflow-wrap:anywhere]">
              <JpNote text={card.note_ko} />
            </p>
          )}
          {others.some((o) => o.text !== altHit) && (
            // 묶음은 "같은 상황에 통하는 말" — 뜻까지 같지는 않을 수 있어 뜻을 함께 보인다.
            <div className="flex flex-col gap-0.5 text-caption leading-loose text-[color:var(--fg-faint)]">
              <span>같은 상황에서 이런 말도 써요</span>
              {others
                .filter((o) => o.text !== altHit)
                .slice(0, 3)
                .map((o) => (
                  <span key={o.text}>
                    <span lang="ja" className="text-[color:var(--fg-soft)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                      <RubyText text={o.markup} />
                    </span>{" "}
                    · {o.ko}
                  </span>
                ))}
            </div>
          )}
          {altHit && (
            <div className="text-caption text-[color:var(--fg-faint)]">
              말한 표현:{" "}
              <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
                {altHit}
              </span>
            </div>
          )}
          {judge && judge.tier !== "exact" && judge.heard && (
            <div className="text-caption text-[color:var(--fg-faint)]">
              들린 말:{" "}
              <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
                {judge.heard}
              </span>
            </div>
          )}
          <div className="flex items-center justify-end gap-1">
            <SpeakButton text={card.ruby ?? card.expression_jp} slow />
            <button
              ref={nextRef}
              type="button"
              onClick={() => onResolved(ok, heardOk)}
              aria-label="다음 문제"
              className={ghost}
              style={{ minHeight: 44 }}
            >
              다음 →
            </button>
          </div>
          {tappedMiss && <UndoMisTap onUndo={undoMiss} className="-mt-2 self-start" />}
          {memoKey && <CardNote cardKey={memoKey} />}
        </div>
      )}
    </div>
  );
}
