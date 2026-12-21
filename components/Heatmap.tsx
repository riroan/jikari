"use client";

import { useState, type KeyboardEvent } from "react";
import { generateCells, toLocalDateKey } from "@/lib/heatmap";
import { intensityBg } from "@/lib/intensity";
import { useClientNow } from "@/lib/use-is-client";
import type { HeatmapData } from "@/lib/types";

const WEEKDAYS_KO = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** 「12월 18일 (수)」 — local calendar date of a heatmap cell. */
export function formatHeatmapDate(date: Date): string {
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS_KO[date.getDay()]})`;
}

/**
 * N-week × 7-day learning heatmap.
 * DESIGN.md § 6: self-contained, CSS grid, 4-level intensity.
 *
 * `now` is optional; when omitted, falls back to a stable client-side
 * timestamp. Tests pass an explicit `now` for determinism.
 *
 * Today's cell carries a 1px outline so users can locate the current
 * day at a glance. The outline uses --fg so it sits on either palette.
 *
 * Detail readout (DESIGN.md "호버 시 날짜 + 카드 수"): instead of a floating
 * tooltip, one quiet line under the grid names the selected day and its
 * count. Defaults to today; mouse hover previews, tap / click / keyboard
 * focus pins. Cells use a roving tabindex so the grid is a single tab stop
 * and arrow keys walk days (←→ one day, ↑↓ one row).
 */
export function Heatmap({
  data,
  now,
  weeks = 7,
}: {
  data: HeatmapData;
  now?: number;
  weeks?: number;
}) {
  const clientNow = useClientNow();
  const ts = now ?? clientNow ?? 0;
  const cells = generateCells(data, ts, weeks * 7);
  const todayKey = ts > 0 ? toLocalDateKey(ts) : null;

  const [pinned, setPinned] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const fallbackIdx = cells.length - 1; // generateCells pushes today last
  const pinnedIdx = pinned === null ? -1 : cells.findIndex((c) => c.key === pinned);
  const focusIdx = pinnedIdx >= 0 ? pinnedIdx : fallbackIdx;
  const hoveredIdx = hovered === null ? -1 : cells.findIndex((c) => c.key === hovered);
  const shownIdx = hoveredIdx >= 0 ? hoveredIdx : focusIdx;
  const shown = cells[shownIdx];

  const moveTo = (idx: number, el: HTMLElement) => {
    const clamped = Math.max(0, Math.min(cells.length - 1, idx));
    setPinned(cells[clamped].key);
    setHovered(null);
    const grid = el.parentElement;
    (grid?.children[clamped] as HTMLElement | undefined)?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>, idx: number) => {
    const step: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: weeks,
      ArrowUp: -weeks,
    };
    if (e.key in step) {
      e.preventDefault();
      moveTo(idx + step[e.key], e.currentTarget);
    } else if (e.key === "Home") {
      e.preventDefault();
      moveTo(0, e.currentTarget);
    } else if (e.key === "End") {
      e.preventDefault();
      moveTo(cells.length - 1, e.currentTarget);
    }
  };

  return (
    <div>
      <div
        className="grid gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}
        role="list"
        aria-label={`지난 ${weeks}주 학습 히트맵`}
        onPointerLeave={() => setHovered(null)}
      >
        {cells.map((cell, idx) => {
          const isToday = cell.key === todayKey;
          const isShown = idx === shownIdx && !isToday;
          return (
            <time
              key={cell.key}
              dateTime={cell.key}
              role="listitem"
              tabIndex={idx === focusIdx ? 0 : -1}
              data-selected={isShown ? "true" : undefined}
              aria-label={
                isToday
                  ? cell.count === 0
                    ? `오늘 ${cell.key}, 학습 없음`
                    : `오늘 ${cell.key}, ${cell.count}장`
                  : cell.count === 0
                    ? `${cell.key}, 학습 없음`
                    : `${cell.key}, ${cell.count}장`
              }
              className="block rounded-[2px] cursor-pointer outline-offset-1 data-[selected=true]:outline data-[selected=true]:outline-1 data-[selected=true]:outline-[color:var(--fg-faint)] focus-visible:outline-2! focus-visible:outline-[color:var(--fg)]!"
              style={{
                aspectRatio: "1 / 1",
                background: intensityBg(cell.intensity),
                outline: isToday ? "1px solid var(--fg)" : undefined,
                outlineOffset: isToday ? "1px" : undefined,
              }}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setHovered(cell.key);
              }}
              onClick={() => {
                setPinned(cell.key);
                setHovered(null);
              }}
              onFocus={() => setPinned(cell.key)}
              onKeyDown={(e) => onKeyDown(e, idx)}
            />
          );
        })}
      </div>
      {shown && ts > 0 && (
        <p
          data-testid="heatmap-readout"
          className="mt-2 text-caption text-[color:var(--fg-soft)] tabular-nums"
        >
          {formatHeatmapDate(shown.date)}
          {shown.key === todayKey && (
            <span className="text-[color:var(--fg-faint)]"> 오늘</span>
          )}
          <span className="text-[color:var(--fg-faint)]"> · </span>
          {shown.count === 0 ? (
            <span className="text-[color:var(--fg-faint)]">학습 없음</span>
          ) : (
            `${shown.count}장`
          )}
        </p>
      )}
    </div>
  );
}
