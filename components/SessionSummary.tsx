"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MixedScript } from "@/components/MixedScript";
import { SpeakButton } from "@/components/SpeakButton";
import { CardNote } from "@/components/CardNote";
import { useMemos } from "@/lib/use-memos";
import { usePathname } from "next/navigation";
import { SUBJECTS } from "@/lib/subjects";
import { topDueKey } from "@/lib/due";
import { useDueByKey } from "@/lib/use-due-by-key";
import { useStore } from "@/lib/store";
import { useClientNow } from "@/lib/use-is-client";
import { forecastDue } from "@/lib/forecast";
import { toLocalDateKey } from "@/lib/heatmap";
import { useLiveMisses } from "@/lib/use-misses";
import type { RunSummary } from "@/lib/quiz-run";
import { useLocalPref } from "@/lib/use-local-pref";
import { RUN_LENGTH_KEY, isRunLengthPref } from "@/lib/use-quiz-run";
import { rankOf } from "@/lib/progression";
import { hookOf } from "@/lib/cosmetics";

/** 이번 판 XP 한 줄 + 승급했으면 도장(判子) 한 번. 폭죽 없음 (DESIGN.md Quiet over loud). */
function XpLine({ from }: { from: number }) {
  const xp = useStore((s) => s.progression?.xp ?? 0);
  const frame = useStore((s) => s.progression?.equip?.frame ?? "");
  const gained = xp - from;
  if (gained <= 0) return null;
  const rank = rankOf(xp);
  const promoted = rankOf(from).index < rank.index;
  return (
    <div className="mt-3 flex items-center gap-3">
      {promoted && (
        <span
          // 프로필에서 장착한 테두리가 있으면 승급 도장에도 쓴다.
          className={`anim-pop-in inline-flex items-center justify-center text-body font-semibold rounded-sm ${
            frame
              ? `frame-${hookOf(frame)} px-3 py-2 text-[color:var(--fg)]`
              : "px-2 py-1 border-2 border-[color:var(--accent-korean)] text-[color:var(--accent-korean)]"
          }`}
          style={{ fontFamily: "var(--font-jp-serif)" }}
        >
          {rank.name}
        </span>
      )}
      <Link href="/rewards" className="text-caption tabular-nums text-[color:var(--fg-faint)] min-h-11 inline-flex items-center">
        +{gained} XP
        {promoted ? " · 승급" : rank.next ? ` · ${rank.next.name}까지 ${(rank.next.xp - xp).toLocaleString("ko-KR")}` : ""}
      </Link>
    </div>
  );
}

const btn =
  "inline-flex items-center justify-center px-4 text-caption tracking-tab border rounded-sm transition-colors";

export function SessionSummary({
  summary,
  onRetry,
  onNext,
  breakdown,
  endlessAvailable = true,
  nextLabel,
}: {
  summary: RunSummary;
  onRetry: () => void;
  onNext: () => void;
  /** 과목별 정답 한 줄 (종합 퀴즈). */
  breakdown?: string;
  /** false면 "끝없이 풀기"를 숨긴다 (무한 설정을 따르지 않는 판). */
  endlessAvailable?: boolean;
  /** 이어지는 단계가 있는 판(오늘의 한 판): onNext를 이 이름의 주 버튼으로 두고 다른 갈 곳은 감춘다. */
  nextLabel?: string;
}) {
  const { total, correct, accuracy, bestStreak, missed } = summary;
  const [runPrefRaw, setRunPref] = useLocalPref(RUN_LENGTH_KEY, "10", isRunLengthPref);
  // 순환하지 않는 판(종합 퀴즈)은 무한 설정을 무시하므로 버튼도 숨긴다.
  const runPref = endlessAvailable ? runPrefRaw : "endless";
  const ref = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const dueByKey = useDueByKey();
  // 다른 과목에 복습이 남아 있으면 홈을 거치지 않고 바로 이어간다.
  const others = SUBJECTS.filter((s) => !pathname.startsWith(s.base));
  const top = topDueKey(dueByKey, others.map((s) => s.dueKey));
  const nextSubject = top && others.find((s) => s.dueKey === top.key);
  // 조용한 마무리: 오늘 분량·내일 예정은 저장된 SRS 기록 그대로다.
  // 재시도/비-SRS 판은 review()를 안 부르므로 숫자가 늘지 않는다.
  const learningStates = useStore((s) => s.learningStates);
  const heatmap = useStore((s) => s.heatmap);
  const goal = useStore((s) => s.settings.dailyGoal);
  const now = useClientNow();
  const missCount = useLiveMisses().length;
  const today = now === null ? 0 : (heatmap[toLocalDateKey(now)] ?? 0);
  const tomorrow = now === null ? 0 : forecastDue(learningStates, now).tomorrow;
  const reached = now !== null && today >= goal;
  // 틀린 카드에 바로 연상 메모 — 한 번에 하나만 연다 (키는 run.record가 채운 cardKey = QuizCard memoKey).
  const memos = useMemos();
  const [noteOpen, setNoteOpen] = useState<string | null>(null);
  const memoBtns = useRef(new Map<string, HTMLButtonElement>());
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <section
      ref={ref}
      tabIndex={-1}
      className="flex flex-col gap-6 outline-none"
      aria-label="세션 요약"
    >
      <div role="status">
        <div
          className="text-[44px] leading-none font-semibold tabular-nums text-[color:var(--fg)]"
          style={{ fontFamily: "var(--font-jp-serif)", letterSpacing: "-0.03em" }}
        >
          {accuracy}
          <span className="text-body text-[color:var(--fg-faint)]">%</span>
        </div>
        <p className="mt-2 text-caption tracking-tab tabular-nums text-[color:var(--fg-faint)]">
          {total}문제 중 {correct}개 정답 · 최고 연속 {bestStreak}
        </p>
        {(summary.relearned ?? 0) > 0 && (
          // 틀린 문제를 판 안에서 다시 물은 결과 — 바로 다시 떠올렸는지가 학습 신호다.
          <p className="mt-1 text-caption tabular-nums text-[color:var(--fg-faint)]">
            다시 물은 {summary.relearned}문제 중 {summary.relearnedCorrect}개 기억
          </p>
        )}
        {breakdown && (
          <p className="mt-1 text-caption tabular-nums text-[color:var(--fg-faint)]">
            {breakdown}
          </p>
        )}
        {summary.xpStart !== undefined && <XpLine from={summary.xpStart} />}
      </div>

      {missed.length > 0 ? (
        <div>
          <h2 className="text-xs tracking-label font-medium text-[color:var(--fg-faint)] mb-2">
            틀린 것 {missed.length}
          </h2>
          <ul className="border-t border-[color:var(--line)]">
            {missed.map((m) => {
              const k = m.cardKey;
              const hasNote = !!k && memos.has(k);
              const open = !!k && noteOpen === k;
              return (
                <li key={m.id} className="border-b border-[color:var(--line)]">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                      {/* 한 줄에 한국어·일본어가 섞이므로(食べる て형) 일본어 부분만 일본어 폰트 */}
                      <span className="text-body text-[color:var(--fg)] break-words min-w-0">
                        <MixedScript text={m.front} />
                      </span>
                      <span className="text-body text-right ml-auto text-[color:var(--accent-progress-text)] break-words min-w-0">
                        <MixedScript text={m.back} />
                      </span>
                    </div>
                    {k && !hasNote && !open && (
                      <button
                        type="button"
                        ref={(el) => {
                          if (el) memoBtns.current.set(k, el);
                          else memoBtns.current.delete(k);
                        }}
                        onClick={() => setNoteOpen(k)}
                        aria-label={`메모 쓰기: ${m.front}`}
                        className="hit-44 shrink-0 inline-flex items-center min-h-[32px] px-1 text-caption break-keep text-[color:var(--fg-faint)] underline decoration-[color:var(--line)] underline-offset-4 hover:text-[color:var(--fg)] transition-colors"
                      >
                        메모
                      </button>
                    )}
                    {m.speak && <SpeakButton text={m.speak} />}
                  </div>
                  {k && (hasNote || open) && (
                    <CardNote
                      cardKey={k}
                      editing={open}
                      onEditingChange={(v) => {
                        setNoteOpen(v ? k : null);
                        // 메모 없이 닫으면 입력란이 사라지므로 행의 「메모」로 포커스를 돌린다
                        if (!v)
                          requestAnimationFrame(() => memoBtns.current.get(k)?.focus({ preventScroll: true }));
                      }}
                      className="pb-3"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="text-body text-[color:var(--fg-soft)]">모두 맞혔어요.</p>
      )}

      <div className="flex flex-col gap-2 pb-[max(0rem,var(--safe-bottom))]">
        {nextLabel && (
          <button
            type="button"
            onClick={onNext}
            style={{ minHeight: 44 }}
            className={`${btn} border-[color:var(--fg)] text-[color:var(--fg)] hover:bg-[color:var(--bg-deep)]`}
          >
            {nextLabel}
          </button>
        )}
        {!nextLabel && reached && (
          <Link
            href="/"
            style={{ minHeight: 44 }}
            className={`${btn} border-[color:var(--fg)] text-[color:var(--fg)] hover:bg-[color:var(--bg-deep)]`}
          >
            홈으로
          </Link>
        )}
        {!nextLabel && nextSubject && top && (
          <Link
            href={nextSubject.base}
            style={{ minHeight: 44 }}
            className={`${btn} ${
              reached
                ? "border-[color:var(--line)] text-[color:var(--fg-soft)]"
                : "border-[color:var(--fg)] text-[color:var(--fg)]"
            } hover:bg-[color:var(--bg-deep)]`}
          >
            다음 복습: {nextSubject.ko} {top.count}장 →
          </Link>
        )}
        {missed.length > 0 && (
          <button
            type="button"
            onClick={onRetry}
            style={{ minHeight: 44 }}
            className={`${btn} ${
              nextLabel || nextSubject || reached
                ? "border-[color:var(--line)] text-[color:var(--fg-soft)]"
                : "border-[color:var(--fg)] text-[color:var(--fg)]"
            } hover:bg-[color:var(--bg-deep)]`}
          >
            틀린 것만 다시
          </button>
        )}
        {!nextLabel && (
          <button
            type="button"
            onClick={onNext}
            style={{ minHeight: 44 }}
            className={`${btn} ${
              reached
                ? "border-transparent text-[color:var(--fg-faint)] hover:text-[color:var(--fg)]"
                : "border-[color:var(--line)] text-[color:var(--fg-soft)] hover:bg-[color:var(--bg-deep)]"
            }`}
          >
            {reached ? "더 풀기" : "계속하기"}
          </button>
        )}
        {!nextLabel && runPref === "10" && (
          // 10문제로 끝나는 게 아쉬우면 여기서 바로 무한으로 (설정 › 한 판 문제 수와 같은 값).
          <button
            type="button"
            onClick={() => {
              setRunPref("endless");
              onNext();
            }}
            style={{ minHeight: 44 }}
            className="text-caption tracking-wide text-[color:var(--fg-faint)] underline underline-offset-4 hover:text-[color:var(--fg)]"
          >
            끝없이 풀기
          </button>
        )}
        {!nextLabel && !reached && (
          <Link
            href="/"
            style={{ minHeight: 44 }}
            className={`${btn} border-transparent text-[color:var(--fg-faint)] hover:text-[color:var(--fg)]`}
          >
            홈으로
          </Link>
        )}
        {now !== null && (
          <p className="mt-1 pt-3 border-t border-[color:var(--line)] flex flex-wrap items-baseline justify-between gap-x-4 text-caption tabular-nums text-[color:var(--fg-faint)]">
            <span>
              오늘 {today}/{goal} · 내일 예정 {tomorrow}장
            </span>
            {missCount > 0 && (
              <Link href="/mistakes" className="underline underline-offset-4 hover:text-[color:var(--fg)]">
                오답 노트 {missCount}
              </Link>
            )}
          </p>
        )}
      </div>
    </section>
  );
}
