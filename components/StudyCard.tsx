"use client";

/**
 * Study card — 플래시카드 공부 화면.
 *
 * 구성 (위→아래): 진행 막대 · 카드 틀(상태 배지, 아이콘, 본문, 되돌리기) · 하단 고정 버튼.
 *
 * `grade`를 주면 하단이 "다시 학습 / 알고있음 (N일 후 복습)" 두 버튼이 되고, 누르면
 * review()로 복습 일정에 기록한다. 되돌리기는 직전 판정 전의 상태 조각으로 되돌린다.
 * 카드 틀 아래 「이미 잘 알아요 · 다시 안 보기」는 markKnown() — box 5, 180일 뒤 복습
 * (이것도 되돌리기 대상). 공부 덱은 쉬는 box 5 카드를 다음 판부터 뺀다 (lib/use-resting).
 * `grade`가 없으면(활용·문법처럼 화면 카드와 SRS 카드가 1:1이 아닌 곳) 이전/다음.
 *
 * `hideable`이면 눈 아이콘으로 본문의 `data-answer` 부분을 가린다 (탭하면 그 카드만 보임).
 * 스와이프와 ← / → 키는 판정 없이 넘겨 보기다.
 */

import { useEffect, useRef, useState } from "react";
import { SpeakButton } from "./SpeakButton";
import { ShadowButton } from "./ShadowButton";
import { QUIET_LINK } from "./NextButton";
import { CardNote } from "./CardNote";
import { useStore, type UndoSnapshot } from "@/lib/store";
import { cardKey, previewKnownDays } from "@/lib/srs";
import { toLocalDateKey } from "@/lib/heatmap";
import { useLocalPref } from "@/lib/use-local-pref";
import { speak as speakText } from "@/lib/tts";
import { LEECH_MISSES, loadReviewLog, missCountOf } from "@/lib/review-log";
import Link from "next/link";
import { MixedScript } from "@/components/MixedScript";
import type { CardMode } from "@/lib/types";

export interface StudyGrade {
  mode: CardMode;
  cardId: string;
  /** review()의 레이팅 갱신용 (퀴즈와 같은 값). */
  difficulty?: number;
  /** 카드 한 장에 기록이 여럿인 과목(활용): 판정이 걸리는 꼴 이름 「て형」 — 버튼에 밝힌다. */
  part?: string;
}

const isOnOff = (r: string): r is "on" | "off" => r === "on" || r === "off";

/** 설정 "공부 카드 자동 발음" (이 기기만). 카드가 바뀔 때마다 발음을 한 번 재생한다. */
export const STUDY_AUTOPLAY_KEY = "jikari-study-autoplay";

export function StudyCard({
  body,
  speak,
  shadow,
  position,
  total,
  onPrev,
  onNext,
  onRestart,
  grade,
  hideable = false,
  onJudged,
  again = false,
}: {
  body: React.ReactNode;
  /** Japanese text to pronounce (study shows both sides, so no answer leak). */
  speak?: string;
  /** Show the 따라 말하기 record/playback button next to the speaker. */
  shadow?: boolean;
  position: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  /** 첫 카드로. 마지막으로 본 카드에서 이어지는 덱에서, 첫 카드가 아닐 때만 보인다. */
  onRestart?: () => void;
  grade?: StudyGrade;
  hideable?: boolean;
  /** 판정 뒤 다음 카드 결정을 페이지가 하고 싶을 때 (lib/use-study-again). 없으면 onNext. */
  onJudged?: (known: boolean) => void;
  /** 이 카드가 "다시 학습"으로 다시 나온 카드인지 — 배지로 알린다. */
  again?: boolean;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  // 데스크톱: ← / → 넘겨 보기, 1 = 다시 학습, 2 = 알고있음 (판정 버튼이 있을 때)
  const nav = useRef<{ onPrev: () => void; onNext: () => void; judge?: (known: boolean) => void }>({ onPrev, onNext });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if ((e.target as HTMLElement | null)?.closest?.("input,textarea,select,[contenteditable]")) return;
      if (e.key === "ArrowRight") nav.current.onNext();
      else if (e.key === "ArrowLeft") nav.current.onPrev();
      else if ((e.key === "1" || e.key === "2") && nav.current.judge) nav.current.judge(e.key === "2");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const review = useStore((s) => s.review);
  const markKnown = useStore((s) => s.markKnown);
  const snapshotForUndo = useStore((s) => s.snapshotForUndo);
  const restoreUndo = useStore((s) => s.restoreUndo);
  const state = useStore((s) => (grade ? s.learningStates[cardKey(grade.mode, grade.cardId)] : undefined));
  const heatmap = useStore((s) => s.heatmap);
  const goal = useStore((s) => s.settings.dailyGoal);
  // 되돌리기 스택: 판정 직전 상태. 카드 틀이 바뀌어도(같은 컴포넌트) 이어진다.
  const [history, setHistory] = useState<UndoSnapshot[]>([]);
  const [hidePref, setHidePref] = useLocalPref("jikari-study-hide", "off", isOnOff);
  const cardTag = grade?.cardId ?? String(position);
  const [revealedFor, setRevealedFor] = useState<string | null>(null);
  const hidden = hideable && hidePref === "on" && revealedFor !== cardTag;
  const [now] = useState(() => Date.now());

  const todayCount = heatmap[toLocalDateKey(now)] ?? 0;
  const part = grade?.part ? <><MixedScript text={grade.part} /> </> : null;
  const knownDays = grade ? previewKnownDays(state, grade.mode, grade.cardId, now) : 0;
  // 자주 틀리는 카드(기록상 LEECH_MISSES번 이상) — 반복보다 연상 메모가 필요하다는 신호.
  // 카드가 바뀔 때만 기기 기록을 읽는다.
  const gradeKey = grade ? cardKey(grade.mode, grade.cardId) : null;
  const [leech, setLeech] = useState<{ key: string; n: number } | null>(null);
  useEffect(() => {
    if (!gradeKey) return;
    const n = missCountOf(loadReviewLog(), gradeKey);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage는 마운트 뒤에만 읽을 수 있다
    setLeech({ key: gradeKey, n });
  }, [gradeKey, state]);
  const leechCount = leech && leech.key === gradeKey ? leech.n : 0;
  const status = again ? "↻ 다시" : !state || state.lastReviewed === 0 ? "New" : state.box >= 5 ? "익힘" : "학습 중";

  const judge = (known: boolean) => {
    if (!grade) return;
    const snap = snapshotForUndo();
    review(grade.mode, grade.cardId, known, "choice", grade.difficulty, undefined, false);
    setHistory((h) => [...h.slice(-19), snap]);
    if (onJudged) onJudged(known);
    else onNext();
  };
  // 「이미 잘 알아요 · 다시 안 보기」: 판정이 아니라 일정에서 치우기 — 180일 뒤 복습까지 안 나온다.
  // 다음 카드로 가는 길은 "알고있음"과 같다 (다시 학습 대기열에서도 빠진다).
  const dismissKnown = () => {
    if (!grade) return;
    const snap = snapshotForUndo();
    markKnown(grade.mode, grade.cardId);
    setHistory((h) => [...h.slice(-19), snap]);
    if (onJudged) onJudged(true);
    else onNext();
  };
  useEffect(() => {
    nav.current = { onPrev, onNext, judge: grade ? judge : undefined };
  });
  const undo = () => {
    const snap = history[history.length - 1];
    if (!snap) return;
    restoreUndo(snap);
    setHistory((h) => h.slice(0, -1));
    onPrev();
  };

  // 카드가 바뀔 때 발음 자동 재생 (설정에서 켰을 때). iOS는 첫 탭 이후부터 소리가 난다.
  const [autoplay] = useLocalPref(STUDY_AUTOPLAY_KEY, "off", isOnOff);
  useEffect(() => {
    if (autoplay === "on" && speak) speakText(speak);
  }, [autoplay, speak]);

  const icon =
    "inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-[color:var(--fg-faint)] hover:text-[color:var(--fg)] transition-colors";

  return (
    <div className="flex flex-col gap-4">
      {/* 모든 과목이 같은 줄: 몇 번째 · 얼마나 왔나 · 오늘 몇 장 */}
      <div className="flex min-h-5 items-center gap-3 text-label tabular-nums text-[color:var(--fg-faint)]">
        <span className="shrink-0 font-medium" aria-live="polite" aria-label={`${position}번째 / ${total}`}>
          {position} / {total}
        </span>
        <div className="flex-1 h-1 rounded-full bg-[color:var(--line)] overflow-hidden">
          <div
            className="h-1 rounded-full bg-[color:var(--accent-progress)] transition-[width]"
            style={{ width: `${total > 0 ? (position / total) * 100 : 0}%` }}
          />
        </div>
        {grade && (
          <span className="shrink-0" aria-label={`오늘 ${todayCount}장, 목표 ${goal}장`}>
            오늘 {todayCount}/{goal}
          </span>
        )}
        {onRestart && position > 1 && (
          <button type="button" onClick={onRestart} className={`${QUIET_LINK} -my-3 shrink-0 whitespace-nowrap`}>
            처음부터
          </button>
        )}
      </div>

      <section className="flex flex-col gap-3 border border-[color:var(--line)] rounded-sm px-4 pt-2 pb-3">
        <div className="flex items-center justify-between gap-2 -mx-1">
          <span
            className={`px-2 py-0.5 text-tiny tracking-wide rounded-sm border ${
              status === "New"
                ? "border-[color:var(--accent-progress)] text-[color:var(--accent-progress-text)]"
                : again
                ? "border-[color:var(--accent-korean)] text-[color:var(--accent-korean)]"
                : "border-[color:var(--line)] text-[color:var(--fg-faint)]"
            }`}
          >
            {status}
          </span>
          {leechCount >= LEECH_MISSES && (
            <Link
              href={`/mistakes#${encodeURIComponent(gradeKey ?? "")}`}
              onClick={(e) => e.stopPropagation()}
              className="ml-2 mr-auto inline-flex items-center min-h-[32px] px-2 whitespace-nowrap text-tiny tracking-wide text-[color:var(--accent-korean)] underline underline-offset-4"
              title="오답 노트에서 연상 메모를 남겨 보세요"
              aria-label={`자주 틀리는 카드 (${leechCount}번) — 오답 노트에서 메모 남기기`}
            >
              자주 틀림 {leechCount}
            </Link>
          )}
          {/* 그림의 오른쪽 끝을 카드 글의 끝과 맞춘다. 마이크 안내문이 생겨도 그림은 제자리(items-start). */}
          <div className="flex items-start -mr-2 [&>button]:mr-0!">
            {hideable && (
              <button
                type="button"
                className={icon}
                aria-pressed={hidePref === "on"}
                aria-label={hidePref === "on" ? "답 보이기" : "답 가리기"}
                onClick={() => setHidePref(hidePref === "on" ? "off" : "on")}
              >
                <EyeIcon off={hidePref === "on"} />
              </button>
            )}
            {speak && <SpeakButton text={speak} />}
            {speak && shadow && <ShadowButton key={speak} />}
          </div>
        </div>

        <div
          data-hide-answers={hidden ? "" : undefined}
          className="select-none touch-pan-y [-webkit-touch-callout:none]"
          onClick={() => hidden && setRevealedFor(cardTag)}
          // 가려져 있을 때는 키보드·낭독기로도 펼칠 수 있게 버튼처럼 동작
          role={hidden ? "button" : undefined}
          tabIndex={hidden ? 0 : undefined}
          aria-label={hidden ? "가린 답 보기" : undefined}
          onKeyDown={(e) => {
            if (hidden && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setRevealedFor(cardTag);
            }
          }}
          onTouchStart={(e) => {
            const t = e.touches[0];
            if (t.clientX < 20) return; // 왼쪽 끝은 iOS 뒤로 가기 몫
            start.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            const s0 = start.current;
            start.current = null;
            if (!s0) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - s0.x;
            if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(t.clientY - s0.y)) {
              (dx < 0 ? onNext : onPrev)();
            }
          }}
        >
          {body}
        </div>
        {hidden && (
          <p className="text-center text-caption text-[color:var(--fg-faint)]">탭해서 보기</p>
        )}
        {/* 「내 메모」 — 답이 보일 때만 (가린 동안엔 메모가 답을 흘릴 수 있다) */}
        {gradeKey && !hidden && <CardNote cardKey={gradeKey} />}

        {grade && (
          <div className="-mx-1 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={undo}
              disabled={history.length === 0}
              aria-label="직전 판정 되돌리기"
              className={`${icon} disabled:opacity-30`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 7H5V3 M5.5 7.5A8 8 0 1 1 4 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {/* 두 판정 버튼과 다투지 않게 카드 틀 안, 되돌리기 맞은편에 조용한 글자로 */}
            <button
              type="button"
              onClick={dismissKnown}
              title="익힘으로 옮기고 6개월 뒤 복습 때까지 공부 목록에서 뺍니다"
              className={`${QUIET_LINK} px-1 text-right`}
            >
              이미 잘 알아요 · 다시 안 보기
            </button>
          </div>
        )}
      </section>

      {/*
        하단 고정 줄. 내용 바로 아래에 두면 예시가 많은 카드에서 버튼이 밀려 엄지 위치가
        바뀐다. body의 overflow-x:hidden 때문에 sticky가 듣지 않아 fixed + spacer로 둔다.
      */}
      <div aria-hidden className={grade ? "h-[calc(5.5rem+var(--sync-gap))]" : "h-[calc(4rem+var(--sync-gap))]"} />
      <div className="fixed inset-x-0 bottom-0 z-30 bg-[color:var(--bg)] border-t border-[color:var(--line)] pl-[var(--safe-left)] pr-[var(--safe-right)] pb-[calc(var(--safe-bottom)+var(--sync-gap))]">
        {grade ? (
          <div className="mx-auto w-full max-w-[390px] lg:max-w-[600px] px-3 pt-3 pb-2 grid grid-cols-[44px_1fr_1fr_44px] gap-1.5">
            <button type="button" onClick={onPrev} className={arrowBtn} aria-label="이전 카드">
              ←
            </button>
            <button
              type="button"
              onClick={() => judge(false)}
              className="min-h-[56px] rounded-sm border border-[color:var(--line)] bg-[color:var(--bg-deep)] text-[color:var(--fg)] flex flex-col items-center justify-center active:opacity-80 transition-opacity"
            >
              <span className="text-body">
                <span className="hidden lg:inline mr-2 text-tiny tabular-nums text-[color:var(--fg-faint)]">1</span>
                다시 학습
              </span>
              {/* 몰랐던 카드는 이번에 한 번 더(3장 뒤), 그리고 내일 다시 */}
              <span className="text-tiny text-[color:var(--fg-faint)]">{part}내일 다시</span>
            </button>
            <button
              type="button"
              onClick={() => judge(true)}
              className="min-h-[56px] rounded-sm bg-[color:var(--fg)] text-[color:var(--bg)] flex flex-col items-center justify-center active:opacity-80 transition-opacity"
            >
              <span className="text-body font-semibold">
                <span className="hidden lg:inline mr-2 text-tiny tabular-nums opacity-60">2</span>
                알고있음
              </span>
              <span className="text-tiny opacity-80 tabular-nums">{part}{knownDays}일 후 복습</span>
            </button>
            <button type="button" onClick={onNext} className={arrowBtn} aria-label="다음 카드">
              →
            </button>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-[390px] lg:max-w-[600px] px-6 flex items-center">
            <button onClick={onPrev} className={navBtn} aria-label="이전 카드">
              ← 이전
            </button>
            <button onClick={onNext} className={navBtn} aria-label="다음 카드">
              다음 →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const arrowBtn =
  "min-h-[56px] inline-flex items-center justify-center text-body text-[color:var(--fg-soft)] hover:text-[color:var(--fg)] transition-colors";

const navBtn =
  "flex-1 text-small text-[color:var(--fg-soft)] tracking-wider hover:text-[color:var(--fg)] transition-colors min-h-[44px] py-4 inline-flex items-center justify-center";

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.8" stroke="currentColor" strokeWidth="1.5" />
      {off && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
    </svg>
  );
}
