"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RubyText } from "./Furigana";
import { SpeakButton } from "./SpeakButton";
import { ERRORS, getCtor, type Recognition } from "./SpeakingCard";
import { dictationReading } from "@/lib/dictation";
import { parseMarkup, stripMarkup } from "@/lib/jp-markup";
import type { ReplyAnswer } from "@/lib/reply-pairs";
import { judgeSpeech, type SpeechJudgement } from "@/lib/speaking";
import { speak, stopSpeaking } from "@/lib/tts";
import type { ExpressionCard } from "@/lib/types";
import { acceptableForms } from "@/lib/write-grade";

type Phase = "idle" | "listening" | "heard" | "revealed";

const ghost =
  "inline-flex items-center justify-center px-4 text-caption tracking-tab text-[color:var(--fg-soft)] border border-[color:var(--line)] rounded-sm hover:bg-[color:var(--bg-deep)] transition-colors";

/**
 * 대답 연습 한 문제: 점원 말을 소리로 듣고(글자는 숨김) 내 대답을 말한다.
 * 정해 둔 대답 중 하나와 똑같이 들리면 정답. 기록은 호출하는 쪽 몫.
 */
export function ReplyCard({
  staff,
  answers,
  onResolved,
}: {
  staff: ExpressionCard;
  answers: readonly ReplyAnswer[];
  onResolved: (ok: boolean) => void;
}) {
  const staffMarkup = staff.ruby ?? staff.expression_jp;
  const [phase, setPhase] = useState<Phase>("idle");
  const [showText, setShowText] = useState(false);
  const [judge, setJudge] = useState<SpeechJudgement | null>(null);
  const [hit, setHit] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [ctor] = useState(getCtor);
  const recRef = useRef<Recognition | null>(null);
  const gotRef = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const targets = useMemo(
    () =>
      answers.flatMap((a) => {
        const reading = dictationReading(a.jp);
        return reading ? [{ ...a, reading, text: stripMarkup(parseMarkup(a.jp)), forms: acceptableForms(a.jp) }] : [];
      }),
    [answers],
  );

  const kill = () => {
    const r = recRef.current;
    if (!r) return;
    r.onresult = r.onerror = r.onend = null;
    r.abort();
    recRef.current = null;
  };
  useEffect(() => kill, []);
  // 문제가 나오면 점원 말을 한 번 들려준다
  useEffect(() => speak(staffMarkup), [staffMarkup]);
  useEffect(() => {
    if (phase === "revealed") nextRef.current?.focus();
  }, [phase]);

  const reveal = (good: boolean) => {
    kill();
    setOk(good);
    setPhase("revealed");
  };

  const start = () => {
    if (!ctor) return;
    stopSpeaking();
    kill();
    const rec = new ctor();
    rec.lang = "ja-JP";
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    gotRef.current = false;
    rec.onresult = (e) => {
      gotRef.current = true;
      const alts = Array.from(e.results[0] ?? [], (a) => a.transcript);
      const js = targets.map((t) => ({ t, j: judgeSpeech(alts, t.reading, t.text, t.forms) }));
      const exact = js.find((x) => x.j.tier === "exact");
      const pick = exact ?? js.find((x) => x.j.tier === "close") ?? js[0];
      setJudge(pick?.j ?? null);
      setHit(exact ? exact.t.jp : null);
      setNotice(null);
      if (exact) reveal(true);
      else setPhase("heard");
    };
    rec.onerror = (e) => {
      if (e.error === "aborted") return;
      gotRef.current = true;
      setNotice(ERRORS[e.error] ?? "음성 인식이 잘 되지 않았어요.");
      setPhase("idle");
    };
    rec.onend = () => {
      if (gotRef.current) return;
      setNotice("목소리가 들리지 않았어요.");
      setPhase("idle");
    };
    recRef.current = rec;
    setNotice(null);
    setPhase("listening");
    try {
      rec.start();
    } catch {
      setNotice("음성 인식을 시작하지 못했어요.");
      setPhase("idle");
    }
  };

  const status =
    phase === "listening"
      ? "듣고 있어요…"
      : phase === "heard" && judge
        ? judge.tier === "close"
          ? "거의 맞아요"
          : "다시 대답해 볼까요?"
        : phase === "revealed" && hit
          ? "잘 대답했어요"
          : (notice ?? "");

  const staffLine = (
    <div className="text-h2 leading-[1.8] font-medium" lang="ja" style={{ fontFamily: "var(--font-jp-serif)", color: "var(--fg)" }}>
      <RubyText text={staffMarkup} />
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-caption tracking-label text-[color:var(--fg-faint)]">점원의 말에 대답해 보세요</p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => speak(staffMarkup)}
            className="inline-flex items-center justify-center min-h-[48px] px-5 text-body border border-[color:var(--fg)] text-[color:var(--fg)] rounded-sm hover:bg-[color:var(--bg-deep)] transition-colors"
          >
            다시 듣기
          </button>
          {phase !== "revealed" && !showText && (
            <button type="button" onClick={() => setShowText(true)} className={ghost} style={{ minHeight: 44 }}>
              글자 보기
            </button>
          )}
        </div>
        {phase !== "revealed" && showText && staffLine}
      </div>

      {phase !== "revealed" && (
        <div className="flex flex-col gap-4">
          {ctor ? (
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={phase === "listening" ? () => { kill(); setPhase("idle"); } : start}
                aria-pressed={phase === "listening"}
                aria-label="대답하기"
                className="speak-mic inline-flex items-center justify-center rounded-full border border-[color:var(--fg)] text-[color:var(--fg)] hover:bg-[color:var(--bg-deep)] transition-colors"
                data-listening={phase === "listening"}
                style={{ width: 56, height: 56 }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              <span className="text-body text-[color:var(--fg-soft)]">{phase === "idle" ? "눌러서 대답하기" : ""}</span>
            </div>
          ) : (
            <p className="text-small text-[color:var(--fg-faint)]">
              이 브라우저는 음성 인식을 지원하지 않아요. 소리 내어 대답한 뒤 직접 확인해 주세요.
            </p>
          )}

          <p role="status" aria-live="polite" className="min-h-[1.5em] text-small text-[color:var(--fg-soft)]">
            {status}
          </p>
          {phase === "heard" && judge?.heard && (
            <div className="text-caption text-[color:var(--fg-faint)]">
              들린 말:{" "}
              <span lang="ja" className="text-[color:var(--accent-korean)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                {judge.heard}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {(!ctor || notice) && (
              <button type="button" onClick={() => reveal(true)} className={ghost} style={{ minHeight: 44 }}>
                대답했다고 표시
              </button>
            )}
            {phase === "heard" && judge?.tier === "close" && (
              <button type="button" onClick={() => reveal(true)} className={ghost} style={{ minHeight: 44 }}>
                이 정도면 OK
              </button>
            )}
            <button type="button" onClick={() => reveal(false)} className={ghost} style={{ minHeight: 44 }}>
              정답 보기
            </button>
          </div>
        </div>
      )}

      {phase === "revealed" && (
        <div className="flex flex-col gap-4 pt-4 border-t border-[color:var(--line)]">
          <p role="status" aria-live="polite" className="text-small text-[color:var(--fg-soft)]">
            {status}
          </p>
          <div className="flex flex-col gap-1">
            {staffLine}
            <p className="text-small text-[color:var(--fg-faint)]">{staff.translation_ko}</p>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-tiny tracking-label text-[color:var(--fg-faint)]">이렇게 대답해요</span>
            {answers.map((a) => (
              <div key={a.jp} className="flex items-center justify-between gap-2">
                <span className="text-body leading-loose">
                  <span
                    lang="ja"
                    className={a.jp === hit ? "text-[color:var(--accent-progress-text)]" : "text-[color:var(--fg)]"}
                    style={{ fontFamily: "var(--font-jp-sans)" }}
                  >
                    <RubyText text={a.jp} />
                  </span>{" "}
                  <span className="text-caption text-[color:var(--fg-faint)]">· {a.ko}</span>
                </span>
                <SpeakButton text={a.jp} />
              </div>
            ))}
          </div>
          {judge && !hit && judge.heard && (
            <div className="text-caption text-[color:var(--fg-faint)]">
              들린 말:{" "}
              <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
                {judge.heard}
              </span>
            </div>
          )}
          <div className="flex justify-end">
            <button
              ref={nextRef}
              type="button"
              onClick={() => onResolved(ok)}
              aria-label="다음 문제"
              className={ghost}
              style={{ minHeight: 44 }}
            >
              다음 →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
