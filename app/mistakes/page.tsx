"use client";


import { preferredFor } from "@/lib/confusion";
import { parseMarkup, stripMarkup } from "@/lib/jp-markup";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChapterQuizDeck } from "@/components/ChapterQuizDeck";
import { ModePageShell } from "@/components/ModePageShell";
import { MixedScript } from "@/components/MixedScript";
import { SpeakButton } from "@/components/SpeakButton";
import { useCardsStore } from "@/lib/cards-store";
import { useClientNow } from "@/lib/use-is-client";
import { groupByRecency, missCard, splitLeeches, removeMiss, restoreMiss, type Miss } from "@/lib/misses";
import { MEMO_MAX, setMemo } from "@/lib/memos";
import { useMemos } from "@/lib/use-memos";
import { useMisses } from "@/lib/use-misses";
import type { AnyMissCard as AnyCard, ChapterMember } from "@/lib/types";

type Resolved = { miss: Miss; member: ChapterMember; card: AnyCard };

function resolve(miss: Miss): Resolved | null {
  const hit = missCard(miss.key);
  return hit ? { miss, member: { chapterId: "mistakes", ...hit.ref }, card: hit.card } : null;
}

/** 앞면은 한국어 힌트 없이, 뒷면은 읽기/뜻. */
function faceBack(c: AnyCard): { front: string; back: string; serif: boolean } {
  if ("expression_jp" in c) return { front: c.expression_jp, back: c.translation_ko, serif: false };
  if ("kanji" in c)
    return {
      front: c.kanji,
      back: `${[...c.onReadings, ...c.kunReadings].join(" · ")} — ${c.koreanSound.join(" ")} ${c.koreanMeaning}`,
      serif: true,
    };
  if ("word" in c) return { front: c.word, back: `${c.reading} — ${c.koreanMeanings.join(", ")}`, serif: false };
  if ("blank" in c) return { front: c.sentence, back: `${c.blank} — ${c.translation}`, serif: false };
  return c.type === "pattern"
    ? { front: c.pattern, back: c.meaningKo, serif: false }
    : { front: c.particles.join(" / "), back: c.rule, serif: false };
}

/** 펼친 줄에서 들려줄 일본어 (한자 한 글자·문법 패턴은 읽기가 하나로 정해지지 않아 뺀다). */
function speakOf(c: AnyCard): string | null {
  if ("expression_jp" in c) return c.expression_jp;
  if ("kanji" in c) return null;
  if ("word" in c) return c.reading;
  if ("blank" in c) return c.sentence.replace("＿＿＿", c.blank);
  return null;
}

export default function MistakesPage() {
  const ready = useCardsStore((s) => s.ready);
  const now = useClientNow();
  const misses = useMisses();
  const [run, setRun] = useState<Resolved[] | null>(null);
  const [undo, setUndo] = useState<Miss | null>(null);

  const memos = useMemos();
  const items = ready ? misses.flatMap((m) => resolve(m) ?? []) : [];
  const { leeches, rest } = splitLeeches(items.map((r) => r.miss));
  const groups = [
    ...(leeches.length ? [{ label: "자주 틀림", items: leeches }] : []),
    ...(now === null ? [] : groupByRecency(rest, now)),
  ];

  return (
    <ModePageShell title="誤答" backLabel={run ? "← 목록" : "← HOME"} backHref={run ? "/mistakes" : "/"}>
      {!ready || now === null ? null : run ? (
        <ChapterQuizDeck
          chapterId="mistakes"
          members={run.map(({ member, card }) => ({ member, card }))}
          fixedOrder
        />
      ) : (
        <div className="flex flex-col gap-6">
          {items.length === 0 ? (
            <p className="text-caption text-[color:var(--fg-faint)] leading-relaxed">
              {undo ? "" : "틀린 카드가 없어요. 퀴즈에서 틀리면 여기에 모여요."}
              {!undo && (
                <Link href="/mix" className="hit-44 mt-3 block w-fit text-small text-[color:var(--accent-progress-text)] underline underline-offset-4">
                  종합 퀴즈로 →
                </Link>
              )}
            </p>
          ) : (
            <>
              <p className="text-caption text-[color:var(--fg-faint)] tracking-wide">
                {items.length}장
              </p>
              <button
                type="button"
                onClick={() => setRun(items.slice(0, 20))}
                className="inline-flex items-center justify-center min-h-[52px] px-4 text-body font-semibold rounded-sm bg-[color:var(--fg)] text-[color:var(--bg)] active:opacity-80 transition-opacity"
              >
                틀린 것만 다시
              </button>
              {groups.map((g) => (
                <section key={g.label}>
                  <h2 className="text-xs tracking-label font-medium text-[color:var(--fg-faint)] mb-1">
                    {g.label}
                  </h2>
                  <ul className="border-t border-[color:var(--line)]">
                    {g.items.map((m) => (
                      <Row
                        key={m.key}
                        r={items.find((r) => r.miss.key === m.key)!}
                        memo={memos.get(m.key) ?? ""}
                        onClear={() => {
                          removeMiss(m.key);
                          setUndo(m);
                        }}
                      />
                    ))}
                  </ul>
                </section>
              ))}
            </>
          )}
          {undo && (
            <p role="status" className="flex items-center gap-2 text-caption text-[color:var(--fg-faint)]">
              지웠어요
              <button
                type="button"
                onClick={() => {
                  restoreMiss(undo);
                  setUndo(null);
                }}
                className="inline-flex items-center min-h-11 px-2 underline underline-offset-2 text-[color:var(--fg-soft)]"
              >
                되돌리기
              </button>
            </p>
          )}
        </div>
      )}
    </ModePageShell>
  );
}

function Row({ r, memo, onClear }: { r: Resolved; memo: string; onClear: () => void }) {
  // /mistakes#<cardKey> 로 들어오면 그 줄을 펼치고 화면에 가져온다 (퀴즈·공부의 "메모 남기기" 링크).
  const [open, setOpen] = useState(
    () => typeof window !== "undefined" && decodeURIComponent(window.location.hash.slice(1)) === r.miss.key,
  );
  const rowRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (open && decodeURIComponent(window.location.hash.slice(1)) === r.miss.key)
      rowRef.current?.scrollIntoView({ block: "center" });
    // 처음 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const { front, back, serif } = faceBack(r.card);
  const speech = speakOf(r.card);
  // 펼쳤을 때만 읽는다 (localStorage) — 목록 렌더마다 읽지 않게.
  const confused = open ? preferredFor(r.miss.key).map((l) => stripMarkup(parseMarkup(l))).slice(0, 3) : [];
  return (
    <li ref={rowRef} className="border-b border-[color:var(--line)]">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          style={{ minHeight: 44 }}
          className="flex-1 min-w-0 flex items-baseline justify-between gap-3 py-2 text-left"
        >
          <span
            lang="ja"
            className="text-body text-[color:var(--fg)] break-words min-w-0"
            style={{ fontFamily: serif ? "var(--font-jp-serif)" : "var(--font-jp-sans)" }}
          >
            {front}
          </span>
          <span className="text-tiny tabular-nums tracking-wide text-[color:var(--fg-faint)] whitespace-nowrap">
            ✕ {r.miss.count}
          </span>
        </button>
        <button
          type="button"
          onClick={onClear}
          aria-label={`${front} 지우기`}
          className="inline-flex items-center justify-center min-h-11 min-w-11 px-1 text-caption text-[color:var(--fg-faint)] hover:text-[color:var(--fg)]"
        >
          지우기
        </button>
      </div>
      {memo && !open && (
        <p lang="ko" className="mb-2 text-caption leading-relaxed whitespace-pre-line break-keep [overflow-wrap:anywhere] line-clamp-3 text-[color:var(--fg-soft)]">
          {memo}
        </p>
      )}
      {open && (
        <div className="pb-3 flex flex-col gap-2">
          <div className="flex items-start gap-1">
            <p className="flex-1 min-w-0 pt-3 text-caption leading-relaxed text-[color:var(--accent-progress-text)]"><MixedScript text={back} /></p>
            {speech && <SpeakButton text={speech} />}
          </div>
          {confused.length > 0 && (
            // 이 카드에서 실제로 골랐던 오답 (기기 로컬 혼동 기록) — 무엇과 헷갈렸는지
            <p className="text-caption leading-relaxed text-[color:var(--fg-soft)]">
              헷갈린 것:{" "}
              {confused.map((c, i) => {
                // 일본어 선지면 Noto Sans JP, 한국어 뜻 선지면 기본(Pretendard)
                const jp = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(c);
                return (
                  <span key={c}>
                    {i > 0 && " · "}
                    <span lang={jp ? "ja" : "ko"} style={jp ? { fontFamily: "var(--font-jp-sans)" } : undefined}>
                      {c}
                    </span>
                  </span>
                );
              })}
            </p>
          )}
          {/* 퀴즈·공부 카드의 「내 메모」와 같은 메모 — 여러 줄로 쓴 메모도 줄바꿈이 남게 textarea */}
          <textarea
            ref={input}
            lang="ko"
            rows={2}
            maxLength={MEMO_MAX}
            enterKeyHint="done"
            aria-label="내 메모 (연상)"
            placeholder="내 메모 (연상)"
            value={draft ?? memo}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={() => setTimeout(() => input.current?.scrollIntoView({ block: "center", behavior: "smooth" }), 300)}
            onBlur={() => {
              if (draft !== null) setMemo(r.miss.key, draft);
              setDraft(null);
            }}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.currentTarget.blur()}
            style={{ minHeight: 44, fontSize: 16 }}
            className="w-full resize-none [field-sizing:content] max-h-[40svh] leading-relaxed py-2 bg-transparent border-b border-[color:var(--line)] focus:border-[color:var(--fg)] outline-none text-[color:var(--fg)] placeholder:text-[color:var(--fg-faint)]"
          />
        </div>
      )}
    </li>
  );
}
