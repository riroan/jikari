"use client";

import { useMemo } from "react";
import { useClientNow } from "@/lib/use-is-client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { overallRating, ratingBand } from "@/lib/rating";
import { useCardsStore } from "@/lib/cards-store";
import { QUIET_LINK } from "@/components/NextButton";
import { Heatmap } from "@/components/Heatmap";
import { HomeHeader } from "@/components/HomeHeader";
import { daysSinceLastStudy, daysStudiedInLast, toLocalDateKey } from "@/lib/heatmap";
import { splitDue, topDueKey, totalDue } from "@/lib/due";
import { REVIEW_DUE_KEYS, REVIEW_KANJI_KEY } from "@/lib/review-deck";
import { isOnOffPref } from "@/lib/use-quiz-run";
import { useDueByKey } from "@/lib/use-due-by-key";
import { SUBJECTS } from "@/lib/subjects";
import { describeVisit, isLastVisit, LAST_VISIT_KEY } from "@/lib/last-visit";
import { useLocalPref } from "@/lib/use-local-pref";
import { forecastDue } from "@/lib/forecast";
import { DailyPhrase } from "@/components/DailyPhrase";
import { useTodayGlance } from "@/lib/today-build";
import { useLiveMisses } from "@/lib/use-misses";
import { DEFAULT_PROGRESSION, pointsOf, rankOf } from "@/lib/progression";

/** 급단 한 줄 — 오늘 목표 진행선과 같은 형식. 누르면 褒美(보상) 페이지. */
function RankLine() {
  const p = useStore((s) => s.progression ?? DEFAULT_PROGRESSION);
  const rank = rankOf(p.xp);
  const ratio = rank.next ? (p.xp - rank.floor) / (rank.next.xp - rank.floor) : 1;
  return (
    <Link href="/rewards" className="hit-44 block mb-4 py-1" aria-label={`${rank.name}, 포인트 ${pointsOf(p)}`}>
      <div className="h-px bg-[color:var(--line)]">
        <div className="h-px bg-[color:var(--fg-faint)]" style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
      </div>
      <div className="mt-1 flex justify-between text-tiny tabular-nums tracking-wide text-[color:var(--fg-faint)]">
        <span>
          <span style={{ fontFamily: "var(--font-jp-serif)" }}>{rank.name}</span>
          {rank.next && ` · ${p.xp.toLocaleString("ko-KR")} / ${rank.next.xp.toLocaleString("ko-KR")}`}
        </span>
        <span>{pointsOf(p).toLocaleString("ko-KR")}pt →</span>
      </div>
    </Link>
  );
}

/**
 * Home structure (post plan-design-review 2026-04-19):
 * one row per subject with 공부 / 퀴즈 buttons on the right.
 * Replaces the previous two-section layout (공부 / 퀴즈) which was
 * growing linearly with each new mode.
 */
export default function Home() {
  // useClientNow() returns null on the server / before hydration, so it
  // doubles as the "have we hydrated" gate — no separate useIsClient
  // call needed here.
  const now = useClientNow();
  const hydrated = now !== null;
  const [lastVisit] = useLocalPref<string>(LAST_VISIT_KEY, "", isLastVisit);
  const lastLabel = lastVisit ? describeVisit(lastVisit) : null;

  const heatmap = useStore((s) => s.heatmap);
  const overall = overallRating(useStore((s) => s.ratings));
  const DAILY_GOAL = useStore((s) => s.settings.dailyGoal);

  const todayCount = hydrated ? heatmap[toLocalDateKey(now)] ?? 0 : 0;
  const studiedToday = todayCount > 0;
  const weekDays = useMemo(
    () => (hydrated ? daysStudiedInLast(heatmap, now, 7) : 0),
    [hydrated, heatmap, now],
  );

  const learningStates = useStore((s) => s.learningStates);
  const tomorrow = useMemo(
    () => (hydrated ? forecastDue(learningStates, now).tomorrow : 0),
    [hydrated, learningStates, now],
  );
  const allDue = useDueByKey();
  // 설정에서 한자를 복습에서 뺐으면 홈의 복습 수·「섞어서」도 실제 덱과 맞춘다.
  const [reviewKanji] = useLocalPref<"on" | "off">(REVIEW_KANJI_KEY, "on", isOnOffPref);
  const dueByKey = useMemo(() => (reviewKanji === "off" ? { ...allDue, kanji: 0 } : allDue), [allDue, reviewKanji]);
  const missCount = useLiveMisses().length;
  const dueCount = useMemo(() => totalDue(dueByKey), [dueByKey]);
  const { today: dueToday, backlog } = splitDue(dueCount, DAILY_GOAL);
  // 3일 이상 쉬었고 복습할 게 있을 때만 (첫 사용·할 일 없음 제외) 조용한 한 줄.
  const gap = hydrated ? daysSinceLastStudy(heatmap, now) : null;
  const welcomeBackCount =
    gap !== null && gap >= 3 && Object.keys(learningStates).length > 0
      ? Math.min(10, dueCount)
      : 0;
  const glance = useTodayGlance(now);
  const todayDone = !!glance && glance.left.review + glance.left.fresh + glance.left.read === 0;
  // 복습만 하고 싶을 때 갈 곳 — 복습이 제일 많이 쌓인 과목. 모드 8개를 하나씩 열어
  // 보지 않아도 오늘 할 일이 바로 시작된다.
  const nextReview = useMemo(() => {
    const top = topDueKey(
      dueByKey,
      SUBJECTS.map((s) => s.dueKey),
    );
    const subject = top && SUBJECTS.find((s) => s.dueKey === top.key);
    if (!top || !subject) return null;
    // 한자·단어·문장·문법 중 due가 있으면 섞어서 한 번에 (/review).
    const mixed = REVIEW_DUE_KEYS.some((k) => (dueByKey[k] ?? 0) > 0);
    return { subject, count: top.count, mixed };
  }, [dueByKey]);

  // 복습이 없을 때 이어갈 곳: 안 본 카드가 가장 많은 과목 (한자·단어·문장·표현).
  const kanjiIds = useCardsStore((st) => st.kanjiIds);
  const vocabIds = useCardsStore((st) => st.vocabIds);
  const sentenceIds = useCardsStore((st) => st.sentenceIds);
  const expressionIds = useCardsStore((st) => st.expressionIds);
  const nextNew = useMemo(() => {
    if (!hydrated || Object.keys(learningStates).length === 0) return null;
    const pools = [
      { ko: "단어", mode: "vocab", href: "/vocab?mode=study&new=1", ids: vocabIds },
      { ko: "한자", mode: "kanji", href: "/kanji?mode=study&new=1", ids: kanjiIds },
      { ko: "문장", mode: "sentence", href: "/sentence?mode=study&new=1", ids: sentenceIds },
      { ko: "표현", mode: "expression", href: "/expressions?mode=study&new=1", ids: expressionIds },
    ];
    let best: { ko: string; href: string; count: number } | null = null;
    for (const p of pools) {
      const count = p.ids.filter((id) => !learningStates[`${p.mode}:${id}`]?.lastReviewed).length;
      if (count > 0 && (!best || count > best.count)) best = { ko: p.ko, href: p.href, count };
    }
    return best;
  }, [hydrated, learningStates, vocabIds, kanjiIds, sentenceIds, expressionIds]);

  return (
    <main className="flex-1 flex justify-center pl-[var(--safe-left)] pr-[var(--safe-right)]">
      {/*
        데스크톱(lg)에서는 두 칸: 왼쪽 = 오늘 할 일·진입점·한마디·히트맵, 오른쪽 = 과목 목록.
        모바일 순서는 그대로 (grid는 lg에서만 켜진다).
      */}
      <div className="w-full max-w-[390px] lg:max-w-[960px] lg:grid lg:grid-cols-2 lg:gap-x-16 lg:items-start px-6 pt-[calc(var(--safe-top)+2rem)] lg:pt-[calc(var(--safe-top)+3.5rem)] pb-[calc(max(2.5rem,var(--safe-bottom))_+_var(--sync-gap))]">
        <div className="lg:col-start-1">
        <HomeHeader
          hydrated={hydrated}
          studiedToday={studiedToday}
          weekDays={weekDays}
          todayCount={todayCount}
          dueCount={dueCount}
          welcomeBackCount={welcomeBackCount}
        />

        <div
          role="progressbar"
          aria-label="오늘 학습 목표"
          aria-valuemin={0}
          aria-valuemax={DAILY_GOAL}
          aria-valuenow={Math.min(todayCount, DAILY_GOAL)}
          className="mb-4"
        >
          <div className="h-px bg-[color:var(--line)]">
            <div
              className="h-px bg-[color:var(--accent-progress)] transition-[width]"
              style={{ width: `${Math.min(todayCount / DAILY_GOAL, 1) * 100}%` }}
            />
          </div>
          <div className="mt-1 text-tiny tabular-nums tracking-wide text-[color:var(--fg-faint)]">
            {todayCount >= DAILY_GOAL
              ? !nextReview && tomorrow > 0
                ? `오늘 목표 달성 · 오늘은 여기까지 — 내일 복습 ${tomorrow}장`
                : "오늘 목표 달성"
              : `오늘 ${todayCount} / ${DAILY_GOAL}`}
          </div>
        </div>

        {hydrated && <RankLine />}

        {glance && !todayDone && (
          // 복습 → 새 카드 → 짧은 글을 버튼 하나로. 새 카드 수는 복습량을 보고 앱이 정한다 (lib/today).
          <Link
            href="/today"
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-[color:var(--accent-progress)] text-[color:var(--on-progress)] rounded-sm px-4 py-4 mb-3 min-h-[56px] active:opacity-80 transition-opacity"
          >
            <span className="text-body font-semibold whitespace-nowrap">
              오늘의 한 판{glance.started && " 이어서"}
            </span>
            <span className="ml-auto text-caption tabular-nums whitespace-nowrap">
              {[
                glance.left.review > 0 && `복습 ${glance.left.review}`,
                glance.left.fresh > 0 && `새 카드 ${glance.left.fresh}`,
                glance.left.read > 0 && "글 1",
              ]
                .filter(Boolean)
                .join(" · ")}{" "}
              →
            </span>
          </Link>
        )}
        {glance && !todayDone && (
          <p className="-mt-1 mb-3 text-tiny tabular-nums tracking-wide text-[color:var(--fg-faint)] break-keep">
            {glance.note}
          </p>
        )}
        {todayDone && (
          <p className="mb-3 text-small text-[color:var(--fg-soft)]">오늘의 한 판을 마쳤어요.</p>
        )}

        {hydrated && (nextReview || lastLabel) && (
          // 한 판 말고 다른 길 — 채운 버튼과 다투지 않게 글자 링크 한 줄로
          <div className="-mt-1 mb-3 flex flex-wrap items-center gap-x-5 text-caption tabular-nums text-[color:var(--fg-soft)]">
            {nextReview && (
              <Link href={nextReview.mixed ? "/review" : nextReview.subject.base} className={`${QUIET_LINK} whitespace-nowrap`}>
                복습만 {dueToday}장 →
              </Link>
            )}
            {lastLabel && (
              <Link href={lastVisit} className={`${QUIET_LINK} whitespace-nowrap`}>
                이어서 {lastLabel} →
              </Link>
            )}
            {backlog > 0 && (
              <span className="basis-full text-tiny tracking-wide text-[color:var(--fg-faint)]">
                남은 복습 {backlog}장
                {dueCount > DAILY_GOAL * 8 && (
                  <Link href="/settings#backlog" className="hit-44 ml-2 underline decoration-[color:var(--line)] underline-offset-4">
                    정리하기 →
                  </Link>
                )}
              </span>
            )}
          </div>
        )}

        {todayDone && !nextReview && nextNew && (
          // 한 판도 복습도 끝났는데 더 하고 싶을 때: 안 본 카드가 가장 많은 과목의 새 카드 덱 (?new=1)
          <Link
            href={nextNew.href}
            className="flex items-center justify-between gap-3 border border-[color:var(--accent-progress)] text-[color:var(--accent-progress-text)] rounded-sm px-4 py-4 mb-3 min-h-[56px] active:opacity-80 transition-opacity"
          >
            <span className="flex items-baseline gap-3">
              <span className="text-body font-semibold">새 카드 공부</span>
              <span className="text-caption tracking-tab tabular-nums">
                {nextNew.ko} {nextNew.count}장 남음
              </span>
            </span>
            <span className="text-caption tracking-wide">→</span>
          </Link>
        )}

        {/* 두 목록 모두 DESIGN.md의 EntryRow: 상자 없이 구분선만, 왼쪽 끝은 화면의 다른 글과 맞춘다. */}
        <h2 className="mt-8 mb-1 text-xs tracking-label font-medium text-[color:var(--fg-faint)]">
          PRACTICE
        </h2>
        <nav
          aria-label="더 공부하기"
          className="border-t border-[color:var(--line)] mb-10"
        >
          {[
            { href: "/chapters", ko: "단원", jp: "単元" },
            { href: "/rank", ko: "랭크전", jp: "腕試し", ...(hydrated && { trail: `N${ratingBand(overall)} · ${overall} →` }) },
            { href: "/mix", ko: "종합 퀴즈", jp: "混合" },
            { href: "/scenes", ko: "장면별 회화", jp: "場面" },
            { href: "/quick", ko: "순발력 말하기", jp: "瞬発" },
            { href: "/build", ko: "문장 만들기", jp: "組立" },
            ...(missCount > 0
              ? [{ href: "/mistakes", ko: "오답 노트", jp: "誤答", trail: `${missCount}장 →` }]
              : []),
            { href: "/reading", ko: "문장 읽기", jp: "音読" },
            { href: "/passages", ko: "짧은 글 읽기", jp: "読解" },
          ].map((e) => (
            <EntryRow key={e.href} {...e} />
          ))}
        </nav>
        </div>

        {/* Subject rows — one per subject with 공부 / 연습 actions */}
        <section className="mb-12 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          <h2 className="mb-1 text-xs tracking-label font-medium text-[color:var(--fg-faint)]">SUBJECTS</h2>
          <div className="border-t border-[color:var(--line)]">
            {SUBJECTS.map((s) => (
              <SubjectRow key={s.base} {...s} />
            ))}
          </div>
        </section>

        <div className="lg:col-start-1">
        {hydrated && <DailyPhrase dateKey={toLocalDateKey(now)} />}

        {/* Heatmap */}
        <section className="mb-8">
          <div className="text-xs text-[color:var(--fg-faint)] tracking-label mb-2.5 font-medium">
            14 WEEKS
          </div>
          {hydrated ? <Heatmap data={heatmap} /> : <div style={{ height: "14px" }} />}
        </section>
        </div>

      </div>
    </main>
  );
}

function SubjectRow({ ko, jp, base }: { ko: string; jp: string; base: string }) {
  return (
    <div className="relative flex items-center py-1 border-b border-[color:var(--line)] active:bg-[color:var(--bg-deep)] transition-colors">
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-body font-medium text-[color:var(--fg)]">
            {ko}
          </span>
          <span
            lang="ja"
            className="text-label text-[color:var(--fg-faint)] tracking-[0.08em] whitespace-nowrap"
            style={{ fontFamily: "var(--font-jp-sans)" }}
          >
            {jp}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0 -mr-3">
        {base !== "/listening" && (
          <ActionLink href={`${base}?mode=study`} label="공부" subject={ko} />
        )}
        <ActionLink href={base} label="연습" subject={ko} stretch />
      </div>
    </div>
  );
}

function ActionLink({
  href,
  label,
  subject,
  stretch,
}: {
  href: string;
  label: string;
  subject: string;
  stretch?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label={`${subject} ${label}`}
      className={`text-caption tracking-wide px-3 py-3 rounded-sm active:bg-[color:var(--bg-deep)] hover:text-[color:var(--fg)] transition-colors min-h-[44px] min-w-[44px] justify-center flex items-center ${
        stretch
          ? "text-[color:var(--fg)] after:absolute after:inset-0 after:content-['']"
          : "relative z-10 text-[color:var(--fg-faint)]"
      }`}
    >
      {label}
    </Link>
  );
}

function EntryRow({
  href,
  ko,
  jp,
  trail = "→",
}: {
  href: string;
  ko: string;
  jp: string;
  trail?: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between py-3 min-h-[52px] border-b border-[color:var(--line)] active:bg-[color:var(--bg-deep)] transition-colors"
    >
      <span className="flex items-baseline gap-3">
        <span className="text-body font-medium text-[color:var(--fg)]">{ko}</span>
        <span
          className="text-label text-[color:var(--fg-faint)] tracking-[0.08em]"
          style={{ fontFamily: "var(--font-jp-sans)" }}
        >
          {jp}
        </span>
      </span>
      <span className="text-caption tabular-nums text-[color:var(--fg-soft)] tracking-wide">
        {trail}
      </span>
    </Link>
  );
}
