"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { NextButton } from "@/components/NextButton";
import { RubyText } from "@/components/Furigana";
import { SpeakButton } from "@/components/SpeakButton";
import { CardNote } from "@/components/CardNote";
import { dictationReading } from "@/lib/dictation";
import { parseMarkup, type Segment } from "@/lib/jp-markup";
import { phraseBreaks } from "@/lib/phrase-breaks";
import type { ReadingItem } from "@/lib/reading";
import { judgeSpeech, type SpeechJudgement } from "@/lib/speaking";
import { acceptableForms } from "@/lib/write-grade";
import { useRecognizer } from "@/lib/use-recognizer";

const btn =
  "inline-flex items-center justify-center rounded-sm border text-body font-medium transition-colors";

/** highlight는 읽기 연습에 무의미한 단서라 벗겨서 평평하게 편다. */
function flatten(segs: Segment[]): Exclude<Segment, { kind: "highlight" }>[] {
  return segs.flatMap((s) => (s.kind === "highlight" ? flatten(s.children) : [s]));
}

/** 어절 하나를 이루는 조각들. seg는 눌러서 읽기를 볼 한자어의 segs 번호, 가나 글이면 null. */
type Piece = { seg: number | null; text: string };

/** 문장을 어절로 묶는다 — 어절 머리(phraseBreaks)와 구두점 뒤에서 나눈다. */
function toPhrases(segs: Segment[], plain: string): Piece[][] {
  const breaks = phraseBreaks(plain);
  const starts = (i: number) => i === 0 || breaks.has(i) || /[、。！？!?]/.test(plain[i - 1]);
  const out: Piece[][] = [];
  let at = 0;
  segs.forEach((s, seg) => {
    if (s.kind === "ruby") {
      if (starts(at)) out.push([]);
      out[out.length - 1].push({ seg, text: s.base });
      at += s.base.length;
    } else if (s.kind === "text") {
      let piece: Piece | null = null;
      for (const ch of s.text.split("")) {
        if (starts(at)) {
          out.push([]);
          piece = null;
        }
        if (!piece) out[out.length - 1].push((piece = { seg: null, text: "" }));
        piece.text += ch;
        at++;
      }
    }
  });
  return out;
}

/**
 * 읽기 연습 한 문장. 후리가나를 가리고 보여준 뒤, 모르는 한자어를 탭하면 그 단어의 읽기만 엿본다.
 * 엿보면 그 문장은 틀린 것으로 친다. SRS와 무관 (결과는 약한 문장 목록과 세션 요약에만).
 */
export function ReadingCard({
  item,
  memoKey,
  onResolved,
}: {
  item: ReadingItem;
  /** 「내 메모」 cardKey (`mode:cardId`) — 정답을 연 뒤에만 보인다. */
  memoKey?: string;
  /** heard: 음성 인식이 읽기와 똑같이 들었음. */
  onResolved: (ok: boolean, peeked: boolean, heard: boolean) => void;
}) {
  const segs = useMemo(() => flatten(parseMarkup(item.markup)), [item.markup]);
  const [peeked, setPeeked] = useState<ReadonlySet<number>>(new Set());
  const [revealed, setRevealed] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const missed = peeked.size > 0;
  const plainText = segs.map((s) => (s.kind === "ruby" ? s.base : s.kind === "text" ? s.text : "")).join("");
  const phrases = useMemo(() => toPhrases(segs, plainText), [segs, plainText]);
  // 「{お疲|つか}れ」처럼 후리가나에서 빠진 앞뒤 가나는 dictationReading이 채운다.
  const kanaText =
    dictationReading(item.markup) ??
    segs.map((s) => (s.kind === "ruby" ? s.furigana : s.kind === "text" ? s.text : "")).join("");

  // 마이크로 읽고 확인 — 음성 인식이 읽기와 똑같이 들으면 바로 정답을 연다. 채점은 그대로 스스로.
  const rec = useRecognizer();
  const ctor = rec.supported;
  const [listening, setListening] = useState(false);
  const [judge, setJudge] = useState<SpeechJudgement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const kill = rec.stop;
  const listen = () => {
    if (!ctor) return;
    if (listening) {
      kill();
      setListening(false);
      return;
    }
    setJudge(null);
    setNotice(null);
    setListening(true);
    rec.listen(
      (alts) => {
        const j = judgeSpeech(alts, kanaText, plainText, acceptableForms(item.markup));
        setJudge(j);
        setNotice(null);
        setListening(false);
        if (j.tier === "exact") setRevealed(true);
      },
      (message) => {
        setNotice(message);
        setListening(false);
      },
    );
  };

  useEffect(() => {
    if (!revealed) return;
    nextRef.current?.focus({ preventScroll: true });
    nextRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [revealed]);

  return (
    <div className="flex flex-col gap-6">
      <p className="text-caption tracking-label text-[color:var(--fg-faint)]">
        소리 내어 읽어 보세요
      </p>

      {!revealed ? (
        <p
          className="text-h2 leading-[2.2] font-medium text-[color:var(--fg)] break-keep [overflow-wrap:anywhere]"
          style={{ fontFamily: "var(--font-jp-serif)" }}
          lang="ja"
        >
          {phrases.map((phrase, pi) => (
            // 버튼은 앞뒤에서 줄이 끊겨 「中止/になって」가 된다 — 어절째로 묶어 둔다
            <span key={pi} className="inline-block max-w-full">
              {phrase.map(({ seg, text }, k) =>
                seg === null ? (
                  <span key={k}>{text}</span>
                ) : peeked.has(seg) ? (
                  <ruby key={k} className="text-[color:var(--fg-soft)]">
                    {text}
                    <rt style={{ fontSize: "0.4em", fontWeight: 400, fontFamily: "var(--font-jp-sans)" }}>
                      {(segs[seg] as Extract<Segment, { kind: "ruby" }>).furigana}
                    </rt>
                  </ruby>
                ) : (
                  <button
                    key={k}
                    type="button"
                    aria-label={`읽기 보기 ${text}`}
                    onClick={() => setPeeked((p) => new Set(p).add(seg))}
                    // 한 글자 단어(服·乾)는 폭이 20px뿐이라 누르기 어렵다. 글자 배치는 그대로 두고
                    // ::before로 터치 영역만 최소 44×44px까지 넓힌다 (넓으면 min()이 0이 돼 그대로).
                    className="relative underline decoration-dotted decoration-[color:var(--fg-faint)] underline-offset-[6px] before:absolute before:top-1/2 before:h-11 before:-translate-y-1/2 before:left-[min(0px,calc((100%-44px)/2))] before:right-[min(0px,calc((100%-44px)/2))] before:content-['']"
                  >
                    {text}
                  </button>
                ),
              )}
            </span>
          ))}
        </p>
      ) : (
        <div
          className="text-h2 leading-[2.2] font-medium text-[color:var(--fg)]"
          style={{ fontFamily: "var(--font-jp-serif)" }}
          lang="ja"
        >
          <RubyText text={item.markup} forceShow />
        </div>
      )}

      {!revealed ? (
        <>
          <p className="text-tiny text-[color:var(--fg-faint)]">
            막히는 한자어를 탭하면 읽기가 보여요. 엿본 문장은 틀린 것으로 쳐요.
          </p>
          {(listening || judge || notice) && (
            <p role="status" aria-live="polite" className="text-small text-[color:var(--fg-soft)]">
              {listening ? (
                "듣고 있어요…"
              ) : notice ? (
                notice
              ) : judge ? (
                <>
                  {judge.tier === "close" ? "거의 맞아요" : "다시 읽어 볼까요?"} · 들린 말:{" "}
                  <span lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
                    {judge.heard || "—"}
                  </span>
                </>
              ) : null}
            </p>
          )}
          <div className="flex gap-3">
            {ctor && (
              <button
                type="button"
                onClick={listen}
                aria-pressed={listening}
                style={{ minHeight: 56 }}
                className={`${btn} flex-1 border-[color:var(--line)] text-[color:var(--fg-soft)] hover:bg-[color:var(--bg-deep)]`}
              >
                {listening ? "그만 듣기" : "읽고 확인"}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                kill();
                setRevealed(true);
              }}
              style={{ minHeight: 56 }}
              className={`${btn} flex-1 border-[color:var(--fg)] bg-[color:var(--fg)] font-semibold text-[color:var(--bg)] active:opacity-80`}
            >
              정답 확인
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-4">
          <p
            className="text-body leading-snug text-[color:var(--fg)] break-keep [overflow-wrap:anywhere]"
            style={{ fontFamily: "var(--font-kr-sans)" }}
          >
            {item.ko}
          </p>
          <div className="flex items-center justify-between gap-3">
            <SpeakButton text={plainText} slow />
            {missed ? (
              <span role="status" className="text-caption text-[color:var(--fg-faint)]">
                엿봤어요 · 다시 나와요
              </span>
            ) : (
              judge?.tier === "exact" && (
                <span role="status" className="text-caption text-[color:var(--accent-progress-text)]">
                  정확하게 읽었어요
                </span>
              )
            )}
          </div>
          {missed ? (
            <NextButton ref={nextRef} onClick={() => onResolved(false, true, false)} />
          ) : (
            <div className="flex gap-3 scroll-mb-[calc(var(--safe-bottom)+1rem)]">
              <button
                type="button"
                onClick={() => onResolved(false, false, false)}
                style={{ minHeight: 56 }}
                className={`${btn} flex-1 border-[color:var(--line)] text-[color:var(--fg-soft)] hover:bg-[color:var(--bg-deep)]`}
              >
                틀렸어요
              </button>
              <button
                type="button"
                ref={nextRef}
                onClick={() => onResolved(true, false, judge?.tier === "exact")}
                style={{ minHeight: 56 }}
                className={`${btn} flex-1 border-[color:var(--fg)] bg-[color:var(--fg)] font-semibold text-[color:var(--bg)] active:opacity-80`}
              >
                맞았어요
              </button>
            </div>
          )}
          {memoKey && <CardNote cardKey={memoKey} />}
        </div>
      )}
    </div>
  );
}
