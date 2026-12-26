"use client";

import { LEVELS, type LevelCounts, type LevelSubject } from "@/lib/levels";
import type { JLPTLevel } from "@/lib/types";
import { useLevel, useStudyMode } from "@/lib/use-level";

/** 고르면 화면이 새 판으로 다시 뜬다 — 키보드·스크린리더의 포커스를 새 칩으로 옮긴다. */
let refocus = false;

/** 고른 칩이 가로 스크롤 밖에 숨지 않게 (페이지는 안 움직인다). */
function keepInView(el: HTMLButtonElement | null) {
  const row = el?.parentElement;
  if (!el || !row) return;
  if (refocus) {
    refocus = false;
    el.focus({ preventScroll: true });
  }
  const left = el.offsetLeft - row.offsetLeft;
  if (left < row.scrollLeft || left + el.offsetWidth > row.scrollLeft + row.clientWidth)
    row.scrollLeft = left - (row.clientWidth - el.offsetWidth) / 2;
}

/** 난이도 고르기: 한 줄 칩. N5가 가장 쉽다. 카드가 없는 레벨은 띄우지 않는다. */
export function LevelChips({
  value,
  onChange,
  counts,
  autoLabel = "내 수준",
  className = "-mt-2 mb-4",
}: {
  value: JLPTLevel | null;
  onChange: (lv: JLPTLevel | null) => void;
  counts: LevelCounts;
  /** 고르지 않았을 때의 이름. 레이팅에 맞춰 내는 곳은 "내 수준", 그냥 다 나오는 곳은 "전체". */
  autoLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label="난이도 (N5가 가장 쉬워요)"
      className={`${className} -mx-6 px-6 py-0.5 flex gap-1.5 overflow-x-auto [scrollbar-width:none] md:mx-0 md:px-0 md:flex-wrap md:overflow-visible`}
    >
      {([null, ...LEVELS] as const)
        .filter((lv) => lv === null || (counts[lv] ?? 0) > 0)
        .map((lv) => (
          <button
            key={lv ?? "auto"}
            type="button"
            aria-pressed={value === lv}
            ref={value === lv ? keepInView : undefined}
            onClick={() => {
              refocus = value !== lv;
              onChange(lv);
            }}
            className={`hit-44 shrink-0 whitespace-nowrap inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-sm border text-caption transition-colors ${
              value === lv
                ? "border-[color:var(--fg)] text-[color:var(--fg)]"
                : "border-[color:var(--line)] text-[color:var(--fg-faint)] hover:text-[color:var(--fg-soft)]"
            }`}
          >
            {lv ? `N${lv}` : autoLabel}
            {lv && <span className="tabular-nums text-tiny">{counts[lv]}</span>}
          </button>
        ))}
    </div>
  );
}

/** 과목 화면용: 난이도 상태까지 물고 있는 칩. 랭크전·약점·새 카드 덱에서는 안 보인다. */
export function SubjectLevelChips({
  subject,
  pool,
  autoLabel,
}: {
  subject: LevelSubject;
  pool?: readonly string[];
  autoLabel?: string;
}) {
  const { level, counts, setLevel, hidden } = useLevel(subject, pool);
  // 공부는 고르지 않으면 N5부터 끝까지 순서대로라 "내 수준"이 아니다
  const study = useStudyMode() === "study";
  if (hidden) return null;
  return <LevelChips value={level} onChange={setLevel} counts={counts} autoLabel={study ? "전체" : autoLabel} />;
}

/** 난이도와 다른 필터(품사·말투·활용형)를 함께 골라 남는 카드가 없을 때. */
export function LevelEmpty() {
  return (
    <p className="pt-8 text-small leading-relaxed text-[color:var(--fg-soft)] break-keep">
      고른 조건에 맞는 카드가 없어요. 위에서 다른 난이도를 골라 보세요.
    </p>
  );
}
