"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ModePageShell } from "@/components/ModePageShell";
import { QuizCard } from "@/components/QuizCard";
import { RubyText } from "@/components/Furigana";
import { SpeakButton } from "@/components/SpeakButton";
import { generateChoices } from "@/lib/data";
import { parseMarkup, stripMarkup } from "@/lib/jp-markup";
import { PASSAGES, passageById, type Passage } from "@/lib/passages";
import type { GrammarPatternCard } from "@/lib/types";
import { useIsClient } from "@/lib/use-is-client";
import { useStore } from "@/lib/store";
import { useLocalPref } from "@/lib/use-local-pref";
import { speak, speakSlow } from "@/lib/tts";
import { useCardsStore } from "@/lib/cards-store";
import { wordsInText } from "@/lib/passage-words";
import { PASSAGE_GRAMMAR } from "@/lib/passage-grammar";

/*
 * 짧은 글 읽기(読解): 여러 문장을 이어 읽고 내용 확인 문제를 푼다. 글은 정적 데이터(lib/passages)라
 * SRS·DB를 건드리지 않고, 글마다 맞힌 수만 기기 로컬에 남긴다. 포인트는 다른 연습 모드처럼 쌓는다.
 */
export default function PassagesPage() {
  return (
    <Suspense fallback={<ModePageShell title="読解" />}>
      <Inner />
    </Suspense>
  );
}

const STORE_KEY = "jikari:passages";

function loadScores(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveScore(id: string, correct: number) {
  try {
    const all = loadScores();
    all[id] = Math.max(all[id] ?? 0, correct);
    localStorage.setItem(STORE_KEY, JSON.stringify(all));
  } catch {
    // 저장이 막힌 환경(사생활 보호 모드)에서는 기록만 건너뛴다
  }
}

const LEVEL = { 5: "N5", 4: "N4", 3: "N3" } as const;
const LEVELS = [5, 4, 3] as const;
/** 목록·"다음 글" 순서: 쉬운 레벨부터 */
const ORDERED = LEVELS.flatMap((l) => PASSAGES.filter((p) => p.level === l));

/** 읽기: 글을 보고 푼다. 듣기: 글을 가리고 소리만 듣고 푼 뒤 글을 연다. */
type Mode = "read" | "listen";
const isMode = (raw: string): raw is Mode => raw === "read" || raw === "listen";
const usePassageMode = () => useLocalPref<Mode>("jikari:passage-mode", "read", isMode);

function ModeChips() {
  const [mode, setMode] = usePassageMode();
  return (
    <div role="group" aria-label="푸는 방법" className="mb-4 flex gap-2">
      {(["read", "listen"] as const).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={mode === m}
          onClick={() => setMode(m)}
          className={`min-h-11 rounded-sm border px-4 text-small ${
            mode === m
              ? "border-[color:var(--fg)] text-[color:var(--fg)]"
              : "border-[color:var(--line)] text-[color:var(--fg-faint)]"
          }`}
        >
          {m === "read" ? "읽고 풀기" : "듣고 풀기"}
        </button>
      ))}
    </div>
  );
}
const plain = (jp: string) => stripMarkup(parseMarkup(jp));

function Inner() {
  const mounted = useIsClient();
  const id = useSearchParams().get("id");
  const passage = id ? passageById.get(id) : undefined;
  if (!mounted) return <ModePageShell title="読解" />;
  if (passage) return <PassageRun key={passage.id} passage={passage} />;
  return <PassageList />;
}

function PassageList() {
  const [scores] = useState(loadScores);
  // 쉬운 레벨부터 아직 안 읽은 첫 글 — 하나라도 읽었을 때만 보인다 (처음엔 목록 맨 위가 곧 시작점)
  const started = Object.keys(scores).length > 0;
  const nextUp = started ? ORDERED.find((p) => scores[p.id] === undefined) : undefined;
  return (
    <ModePageShell title="読解">
      <p className="mb-6 text-small leading-relaxed text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">
        메모·메일·공지처럼 생활에서 읽는 짧은 글. 끝까지 읽고 필요한 정보를 찾는 연습이에요. 듣고 풀기는 글을 가린 채 소리로만 풀어요.
      </p>
      <ModeChips />
      {nextUp && (
        <Link
          href={`/passages?id=${nextUp.id}`}
          data-testid="passage-next-up"
          className="mb-6 flex min-h-11 items-baseline gap-3 border-b border-[color:var(--line)] pb-3"
        >
          <span className="shrink-0 text-label text-[color:var(--fg-faint)]">이어서 읽기</span>
          <span className="min-w-0 truncate text-body font-medium text-[color:var(--fg)]">{nextUp.title}</span>
          <span className="shrink-0 text-label text-[color:var(--fg-faint)]">
            {LEVEL[nextUp.level]} · {nextUp.kind}
          </span>
        </Link>
      )}
      {LEVELS.map((level) => (
        <section key={level} aria-label={LEVEL[level]} className="mb-6">
          <h2 className="mb-2 flex justify-between text-label tracking-label text-[color:var(--fg-faint)]">
            <span>{LEVEL[level]}</span>
            <span className="tabular-nums">
              {ORDERED.filter((p) => p.level === level && scores[p.id] !== undefined).length}/
              {ORDERED.filter((p) => p.level === level).length}
            </span>
          </h2>
          <nav className="flex flex-col gap-px overflow-hidden rounded-sm border border-[color:var(--line)] bg-[color:var(--line)]">
            {ORDERED.filter((p) => p.level === level).map((p) => {
              const done = scores[p.id];
              return (
                <Link
                  key={p.id}
                  href={`/passages?id=${p.id}`}
                  className="flex min-h-[44px] items-center justify-between gap-3 bg-[color:var(--bg)] px-4 py-3 transition-colors hover:bg-[color:var(--bg-deep)] active:bg-[color:var(--bg-deep)]"
                >
                  <span className="flex min-w-0 items-baseline gap-3">
                    <span className="truncate text-body font-medium text-[color:var(--fg)]">{p.title}</span>
                    <span className="shrink-0 text-label text-[color:var(--fg-faint)]">{p.kind}</span>
                  </span>
                  <span className="shrink-0 text-caption tabular-nums text-[color:var(--fg-soft)]">
                    {done === undefined ? "→" : `${done}/${p.questions.length}`}
                  </span>
                </Link>
              );
            })}
          </nav>
        </section>
      ))}
    </ModePageShell>
  );
}

function PassageRun({ passage }: { passage: Passage }) {
  const earnPractice = useStore((s) => s.earnPractice);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const [qi, setQi] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [showKo, setShowKo] = useState(false);
  const [mode] = usePassageMode();
  const finished = qi >= passage.questions.length;
  const q = passage.questions[qi];
  const spoken = passage.lines.map(([jp]) => plain(jp)).join("");
  // 듣고 풀기: 글은 다 풀고 나서 연다
  const hidden = mode === "listen" && !finished;
  const next = ORDERED[(ORDERED.indexOf(passage) + 1) % ORDERED.length];

  return (
    <ModePageShell title="読解" backHref="/passages" backLabel="← 목록">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-body font-medium text-[color:var(--fg)]">{passage.title}</h2>
        <span className="shrink-0 text-label text-[color:var(--fg-faint)]">
          {passage.kind} · {LEVEL[passage.level]}
        </span>
      </div>
      {hidden ? (
        <section aria-label="듣기" className="mb-6 flex flex-col gap-3 border-y border-[color:var(--line)] py-4">
          <p className="text-small text-[color:var(--fg-soft)]">글은 문제를 다 풀면 보여요. 몇 번이든 다시 들을 수 있어요.</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => speak(spoken)}
              className="min-h-11 rounded-sm border border-[color:var(--fg)] px-5 text-small text-[color:var(--fg)]"
            >
              듣기
            </button>
            <button
              type="button"
              onClick={() => speakSlow(spoken)}
              className="min-h-11 rounded-sm border border-[color:var(--line)] px-5 text-small text-[color:var(--fg-soft)]"
            >
              천천히
            </button>
          </div>
        </section>
      ) : (
        <section aria-label="본문" className="mb-6 border-y border-[color:var(--line)] py-3">
          <div className="flex items-start gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              {passage.lines.map(([jp, ko, who], i) => (
                <p key={i} className="flex gap-3">
                  {/* 대화문이면 말하는 사람 (점원 · 손님) */}
                  {who && (
                    <span className="w-10 shrink-0 pt-[0.6em] text-label text-[color:var(--fg-faint)]">{who}</span>
                  )}
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span
                      lang="ja"
                      className="text-[17px] leading-loose text-[color:var(--fg)] [overflow-wrap:anywhere]"
                      style={{ fontFamily: "var(--font-jp-sans)" }}
                    >
                      <RubyText text={jp} />
                    </span>
                    {finished && showKo && <span className="text-small text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{ko}</span>}
                  </span>
                </p>
              ))}
            </div>
            <SpeakButton text={spoken} />
          </div>
        </section>
      )}

      {!finished && q && (
        <QuizCard
          key={`${passage.id}:${qi}:${seed}`}
          question={
            <p className="text-body leading-relaxed text-[color:var(--fg)] break-keep [overflow-wrap:anywhere]">
              <span className="mr-2 text-caption tabular-nums text-[color:var(--fg-faint)]">
                {qi + 1}/{passage.questions.length}
              </span>
              {q.q}
            </p>
          }
          minQuestionHeight={0}
          input={{ mode: "choice", ...generateChoices(q.a, q.wrong, seed + qi) }}
          back={
            // 답의 근거가 된 문장 — 어디를 읽으면 되는지 짚는다
            <div className="flex flex-col gap-1 border-t border-[color:var(--line)] pt-3">
              <span className="text-label text-[color:var(--fg-faint)]">근거</span>
              <span lang="ja" className="text-meta leading-loose text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                <RubyText text={passage.lines[q.at][0]} />
              </span>
              <span className="text-small text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{passage.lines[q.at][1]}</span>
            </div>
          }
          onResolved={(ok) => {
            earnPractice(`passage:${passage.id}:${qi}`, ok, false);
            const total = correct + (ok ? 1 : 0);
            setCorrect(total);
            if (qi + 1 >= passage.questions.length) saveScore(passage.id, total);
            setQi((i) => i + 1);
          }}
        />
      )}

      {finished && (
        <section aria-label="결과" className="flex flex-col gap-4">
          <p className="text-body text-[color:var(--fg)]">
            {passage.questions.length}문제 중 <span className="tabular-nums font-medium">{correct}</span>개 맞혔어요.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowKo((s) => !s)}
              className="min-h-11 rounded-sm border border-[color:var(--line)] px-4 text-small text-[color:var(--fg)]"
              aria-pressed={showKo}
            >
              {showKo ? "해석 숨기기" : "해석 보기"}
            </button>
            <button
              type="button"
              onClick={() => {
                setQi(0);
                setCorrect(0);
                setShowKo(false);
                setSeed((s) => s + 7);
              }}
              className="min-h-11 rounded-sm border border-[color:var(--line)] px-4 text-small text-[color:var(--fg)]"
            >
              다시 풀기
            </button>
            <Link
              href={`/passages?id=${next.id}`}
              className="inline-flex min-h-11 items-center rounded-sm bg-[color:var(--fg)] px-4 text-small text-[color:var(--bg)]"
            >
              다음 글 →
            </Link>
          </div>
          <PassageGrammar passage={passage} />
          <PassageWords passage={passage} />
        </section>
      )}
    </ModePageShell>
  );
}

/** 이 글에 쓰인 문형 — 글 속에서 본 문형을 문법 카드로 이어 준다 (손으로 고른 목록, lib/passage-grammar). */
function PassageGrammar({ passage }: { passage: Passage }) {
  const grammar = useCardsStore((s) => s.grammar);
  const cards = useMemo(
    () =>
      (PASSAGE_GRAMMAR[passage.id] ?? [])
        .map((id) => grammar.find((g) => g.id === id))
        .filter((g): g is GrammarPatternCard => g?.type === "pattern"),
    [passage, grammar],
  );
  if (!cards.length) return null;
  return (
    <div className="flex flex-col gap-1 border-t border-[color:var(--line)] pt-3" data-testid="passage-grammar">
      <span className="text-label text-[color:var(--fg-faint)]">이 글의 문법</span>
      <ul className="flex flex-col gap-1.5">
        {cards.map((g) => (
          <li key={g.id} className="flex flex-wrap items-baseline gap-x-2 text-caption">
            <Link
              href={`/search?q=${encodeURIComponent(plain(g.pattern).replace(/[〜~]/g, ""))}`}
              lang="ja"
              className="text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4"
              style={{ fontFamily: "var(--font-jp-sans)" }}
            >
              <RubyText text={g.pattern} />
            </Link>
            <span className="text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{g.koreanStructure}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 이 글에 나온 단어 카드 — 읽은 글에서 단어장으로 (누르면 검색으로 그 단어를 본다). */
function PassageWords({ passage }: { passage: Passage }) {
  const vocab = useCardsStore((s) => s.vocab);
  const words = useMemo(
    () => wordsInText(passage.lines.map(([jp]) => jp).join(""), vocab),
    [passage, vocab],
  );
  if (!words.length) return null;
  return (
    <div className="flex flex-col gap-1 border-t border-[color:var(--line)] pt-3" data-testid="passage-words">
      <span className="text-label text-[color:var(--fg-faint)]">이 글의 단어</span>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
        {words.map((w) => (
          <li key={w.id} className="inline-flex items-baseline gap-1 text-caption">
            <Link
              href={`/search?q=${encodeURIComponent(w.word)}`}
              lang="ja"
              className="text-[color:var(--fg)] underline decoration-[color:var(--line)] underline-offset-4"
              style={{ fontFamily: "var(--font-jp-serif)" }}
            >
              {w.word}
            </Link>
            {w.reading !== w.word && (
              <span lang="ja" className="text-[color:var(--fg-faint)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                {w.reading}
              </span>
            )}
            <span className="text-[color:var(--fg-soft)]">{w.koreanMeanings[0]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
