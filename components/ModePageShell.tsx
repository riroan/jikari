"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { recordVisit } from "@/lib/last-visit";
import { QuizStats } from "./QuizStats";
import { useStore } from "@/lib/store";
import { useDueByKey } from "@/lib/use-due-by-key";
import { useActiveRun, useRelearning } from "@/lib/active-run";
import type { QuizStatKey } from "@/lib/types";
import { SUBJECTS } from "@/lib/subjects";

/** 일본어 제목 옆에 붙이는 한국어 뜻 — 처음 온 사람이 混合·組立가 뭔지 알 수 있게. */
const TITLE_KO: Record<string, string> = {
  ...Object.fromEntries(SUBJECTS.map((s) => [s.jp, s.ko])),
  混合: "종합 퀴즈",
  組立: "문장 만들기",
  復習: "복습",
  今日: "오늘의 한 판",
  場面: "장면별 회화",
  瞬発: "순발력 말하기",
  誤答: "오답 노트",
  音読: "문장 읽기",
  読解: "짧은 글 읽기",
  単元: "단원",
  進捗: "진도",
  設定: "설정",
  検索: "검색",
  級段: "급단",
  商店: "상점",
};

/**
 * Shared page shell for all mode/utility routes. Replaces ~11 local `Shell`
 * copies that drifted in tiny ways (items-center vs baseline, missing 44px
 * touch targets, varying header margins). Consolidating means the next
 * header change lands in one place.
 *
 * Variants:
 *   titleVariant="default"  → 22px serif, used by 漢字/単語/文法/etc.
 *   titleVariant="subdued"  → 15px soft, used by /expressions.
 *   statKey                  → omit for pages without a quiz stats tally
 *                              (/progress, /settings, /chapters).
 *   headerMarginPx           → override the 32px default for utility pages
 *                              that want breathing room (40/48).
 *   afterHeader              → slot between header and children (e.g. grammar
 *                              TabBar).
 */
export interface ModePageShellProps {
  title: React.ReactNode;
  statKey?: QuizStatKey;
  /**
   * Subject key into the per-mode due-count map (see lib/due.ts).
   * Pages with a 1:1 SRS mode pass the mode name; sentence/particle pages
   * pass "sentence_vocab"/"sentence_particle" to disambiguate the shared mode.
   * When provided + > 0, a small 복습 N appears next to QuizStats in the row under the header.
   */
  dueKey?: string;
  /**
   * Back-link target. Defaults to "/" with the "← HOME" affordance the
   * mode pages all share. Override (with backLabel) for child routes
   * that want to return somewhere other than home — e.g.
   * /chapters/[id] returns to /chapters.
   */
  backHref?: string;
  backLabel?: string;
  titleVariant?: "default" | "subdued";
  headerMarginPx?: number;
  afterHeader?: React.ReactNode;
  /**
   * 데스크톱(lg ≥1024px) 폭. "default"는 퀴즈·공부용 600px, "wide"는 목록·통계용
   * 960px. 모바일·태블릿 세로에서는 둘 다 390px 그대로다.
   */
  desktopWidth?: "default" | "wide";
  children?: React.ReactNode;
}

export function ModePageShell({
  title,
  statKey,
  dueKey,
  backHref = "/",
  backLabel = "← HOME",
  titleVariant = "default",
  headerMarginPx = 32,
  afterHeader,
  desktopWidth = "default",
  children,
}: ModePageShellProps) {
  const dueByKey = useDueByKey();
  const pathname = usePathname();
  // 홈의 「이어서」: 과목 화면이면 마지막 방문으로 기록 (이 기기만)
  useEffect(() => recordVisit(pathname, window.location.search), [pathname]);
  const activeRun = useActiveRun();
  const relearning = useRelearning();
  const dueCount = dueKey ? dueByKey[dueKey] ?? 0 : 0;
  const hasStat = useStore((s) => {
    const st = statKey && s.quizStats[statKey];
    return !!st && st.correct + st.wrong > 0;
  });
  const progress = !activeRun ? null : activeRun.total !== null ? (
    <span
      className="shrink-0"
      aria-label={`${activeRun.total}문제 중 ${Math.min(activeRun.count + 1, activeRun.total)}번째`}
    >
      {Math.min(activeRun.count + 1, activeRun.total)} / {activeRun.total}
    </span>
  ) : activeRun.count > 0 ? (
    // 무한 판: 끝이 없으니 여기서 멈추고 요약을 본다.
    <span className="flex shrink-0 items-center gap-2">
      <span>∞ {activeRun.count}문제</span>
      <button
        type="button"
        onClick={activeRun.finish}
        className="hit-44 px-1 underline underline-offset-4 hover:text-[color:var(--fg)]"
      >
        그만하기
      </button>
    </span>
  ) : null;
  const titleClass =
    titleVariant === "subdued"
      ? "text-meta tracking-tab text-[color:var(--fg-soft)]"
      : "text-title leading-none font-semibold tracking-tab text-[color:var(--fg)]";

  return (
    // 좌우 안전 영역은 화면 가장자리 기준이라 바깥 main에 둔다. 가운데 정렬된
    // 390px 박스 안쪽에 두면 박스가 이미 가장자리에서 먼 가로 모드에서 내용 폭만
    // 줄어(342→266px) 제목과 버튼이 줄바꿈된다.
    <main className="flex-1 flex justify-center pl-[var(--safe-left)] pr-[var(--safe-right)]">
      <div className={`w-full max-w-[390px] ${desktopWidth === "wide" ? "lg:max-w-[960px]" : "lg:max-w-[600px]"} px-6 flex flex-col pt-[calc(var(--safe-top)+1rem)] md:pt-[calc(var(--safe-top)+2rem)] pb-[calc(max(1.5rem,var(--safe-bottom))_+_var(--sync-gap))] md:pb-[calc(max(2.5rem,var(--safe-bottom))_+_var(--sync-gap))]`}>
        <header
          className="flex justify-between items-baseline gap-2 mb-[var(--header-mb-mobile)] md:mb-[var(--header-mb)]"
          style={
            {
              "--header-mb": `${headerMarginPx}px`,
              "--header-mb-mobile": `${Math.min(headerMarginPx, 16)}px`,
            } as React.CSSProperties
          }
        >
          <Link
            href={backHref}
            className="shrink-0 whitespace-nowrap inline-flex items-center min-h-[44px] -ml-2 px-2 text-caption text-[color:var(--fg-faint)] tracking-wider hover:text-[color:var(--fg)]"
          >
            {backLabel}
          </Link>
          <h1
            className={`${titleClass} shrink-0 whitespace-nowrap`}
            style={{ fontFamily: "var(--font-jp-serif)" }}
          >
            {typeof title === "string" && TITLE_KO[title] ? <span>{title}</span> : title}
            {typeof title === "string" && TITLE_KO[title] && " "}
            {typeof title === "string" && TITLE_KO[title] && (
              <span
                className="ml-1 text-tiny font-normal tracking-normal text-[color:var(--fg-faint)]"
                style={{ fontFamily: "var(--font-kr-sans)" }}
              >
                {TITLE_KO[title]}
              </span>
            )}
          </h1>
        </header>
        {afterHeader}
        {relearning && (
          <p className="-mt-2 mb-3 text-caption tracking-wide text-[color:var(--accent-korean)]">
            ↻ 아까 틀린 문제
          </p>
        )}
        {(hasStat || dueCount > 0 || progress) && (
          // 머리글엔 돌아가기와 제목만. 기록·복습 수·진행은 그 아래 한 줄에 — 왼쪽은 쌓인 것, 오른쪽은 지금 판.
          <div className="-mt-1 mb-3 flex min-h-5 items-center justify-between gap-3 text-caption tabular-nums text-[color:var(--fg-faint)]">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 whitespace-nowrap">
              {statKey && <QuizStats statKey={statKey} />}
              {dueCount > 0 && (
                <span className="text-[color:var(--accent-progress-text)]" aria-label={`복습 ${dueCount}장 대기`}>
                  복습 {dueCount}
                </span>
              )}
            </div>
            {progress}
          </div>
        )}
        {children}
      </div>
    </main>
  );
}
