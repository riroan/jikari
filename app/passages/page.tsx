"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ModePageShell } from "@/components/ModePageShell";
import { passageById, type Passage } from "@/lib/passages";
import { useIsClient } from "@/lib/use-is-client";
import { ORDERED_PASSAGES, PASSAGE_LEVEL, PASSAGE_LEVELS } from "@/lib/passage-list";
import { usePassageScores } from "@/lib/use-passage-scores";
import { PassageRun, usePassageMode } from "@/components/PassageRun";

/*
 * 짧은 글 읽기(読解): 여러 문장을 이어 읽고 내용 확인 문제를 푼다. 글은 정적 데이터(lib/passages)라
 * SRS·DB를 건드리지 않고, 글마다 맞힌 수만 남긴다. 포인트는 다른 연습 모드처럼 쌓는다.
 */
export default function PassagesPage() {
  return (
    <Suspense fallback={<ModePageShell title="読解" />}>
      <Inner />
    </Suspense>
  );
}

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

function Inner() {
  const mounted = useIsClient();
  const id = useSearchParams().get("id");
  const passage = id ? passageById.get(id) : undefined;
  if (!mounted) return <ModePageShell title="読解" />;
  if (passage)
    return (
      <ModePageShell title="読解" backHref={`/passages?level=${passage.level}`} backLabel="← 목록">
        <PassageRun key={passage.id} passage={passage} />
      </ModePageShell>
    );
  return <PassageList />;
}

function PassageList() {
  const scores = usePassageScores();
  // 쉬운 레벨부터 아직 안 읽은 첫 글 — 하나라도 읽었을 때만 보인다 (처음엔 목록 맨 위가 곧 시작점)
  const started = Object.keys(scores).length > 0;
  const nextUp = started ? ORDERED_PASSAGES.find((p) => scores[p.id] === undefined) : undefined;
  // 글에서 돌아올 땐 읽던 레벨로
  const from = Number(useSearchParams().get("level"));
  const [level, setLevel] = useState<Passage["level"]>(
    () => PASSAGE_LEVELS.find((l) => l === from) ?? nextUp?.level ?? 5,
  );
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
            {PASSAGE_LEVEL[nextUp.level]} · {nextUp.kind}
          </span>
        </Link>
      )}
      {/* 130편을 한 줄로 늘어놓으면 끝이 안 보인다 — 레벨 하나씩 */}
      <div role="tablist" aria-label="레벨" className="flex gap-6 border-b border-[color:var(--line)]">
        {PASSAGE_LEVELS.map((l) => {
          const all = ORDERED_PASSAGES.filter((p) => p.level === l);
          const on = l === level;
          return (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setLevel(l)}
              className={`-mb-px min-h-11 border-b-2 text-small transition-colors ${
                on ? "border-[color:var(--accent-korean)] text-[color:var(--fg)]" : "border-transparent text-[color:var(--fg-faint)]"
              }`}
            >
              {PASSAGE_LEVEL[l]}{" "}
              <span className="text-tiny tabular-nums">
                {all.filter((p) => scores[p.id] !== undefined).length}/{all.length}
              </span>
            </button>
          );
        })}
      </div>
      <section aria-label={PASSAGE_LEVEL[level]} className="mb-6">
        <nav>
          {ORDERED_PASSAGES.filter((p) => p.level === level).map((p) => {
            const done = scores[p.id];
            return (
              <Link
                key={p.id}
                href={`/passages?id=${p.id}`}
                className="flex min-h-[44px] items-center justify-between gap-3 border-b border-[color:var(--line)] py-3 transition-colors active:bg-[color:var(--bg-deep)]"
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
    </ModePageShell>
  );
}
