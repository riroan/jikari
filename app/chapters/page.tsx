"use client";

import { useIsClient } from "@/lib/use-is-client";
import { ChapterMastery, useChapterLevels, type ChapterSort } from "@/components/ChapterMastery";
import { ModePageShell } from "@/components/ModePageShell";
import { useLocalPref } from "@/lib/use-local-pref";
import { LevelChips } from "@/components/LevelChips";
import { countLevels } from "@/lib/levels";
import { useLevelPref } from "@/lib/use-level";
import { useCardsStore } from "@/lib/cards-store";

const SORT_OPTIONS: { id: ChapterSort; label: string }[] = [
  { id: "recommended", label: "추천 순서" },
  { id: "default", label: "기본" },
  { id: "mastery-asc", label: "약한 순" },
  { id: "due-desc", label: "복습 순" },
];

const isValidSort = (raw: string): raw is ChapterSort =>
  raw === "recommended" || raw === "default" || raw === "mastery-asc" || raw === "due-desc";

export default function ChaptersPage() {
  const mounted = useIsClient();
  const hasChapters = useCardsStore((s) => s.chapters.length > 0);
  // Lives in localStorage rather than the remote progress store: this is
  // a UI ergonomic, not learning data, and the DB schema doesn't carry it.
  const [sort, setSort] = useLocalPref<ChapterSort>(
    "jikari-chapter-sort",
    "recommended",
    isValidSort,
  );

  // 단원은 한 레벨로 딱 나뉘지 않으니 과목 화면의 난이도와 따로 기억한다.
  const [levelPref, setLevel] = useLevelPref("jikari-chapter-level");
  const counts = countLevels(useChapterLevels().values());
  const level = levelPref && counts[levelPref] ? levelPref : null;

  return (
    <ModePageShell title="単元">
      {hasChapters && <LevelChips value={level} onChange={setLevel} counts={counts} autoLabel="전체" />}
      {hasChapters && <SortChoice value={sort} onChange={setSort} />}
      {hasChapters && sort === "recommended" && !level && (
        <p className="-mt-1 mb-4 text-caption leading-relaxed text-[color:var(--fg-faint)] break-keep">
          처음이라면 위에서부터 차례로 하면 돼요. 인사·숫자·음식처럼 쉬운 생활 기초가 먼저 나와요.
        </p>
      )}
      <ChapterMastery mounted={mounted} sort={sort} level={level} />
    </ModePageShell>
  );
}

function SortChoice({
  value,
  onChange,
}: {
  value: ChapterSort;
  onChange: (next: ChapterSort) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="단원 정렬"
      className="mb-4 flex border border-[color:var(--line)] rounded-sm overflow-hidden"
    >
      {SORT_OPTIONS.map((o, i) => {
        const active = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            className={`flex-1 whitespace-nowrap px-1 py-1.5 text-caption min-h-11 transition-colors ${
              i > 0 ? "border-l border-[color:var(--line)]" : ""
            } ${
              active
                ? "bg-[color:var(--bg-deep)] text-[color:var(--fg)]"
                : "text-[color:var(--fg-faint)] hover:text-[color:var(--fg)]"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
