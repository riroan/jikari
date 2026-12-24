import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { AccuracyTrend } from "@/components/AccuracyTrend";
import { accuracyTrend } from "@/lib/review-log";

afterEach(() => cleanup());

const NOW = new Date(2026, 11, 20, 18).getTime();
const at = (daysAgo: number) => new Date(2026, 11, 20 - daysAgo, 12).getTime();
const e = (k: string, t: number, ok: boolean, b = 1) => ({ k, t, ok, m: "c" as const, b });

describe("AccuracyTrend", () => {
  const log = [
    ...Array.from({ length: 10 }, (_, i) => e("kanji:a", at(0), i < 9, 4)),
    ...Array.from({ length: 10 }, (_, i) => e("vocab:b", at(5), i < 6, 1)),
    ...Array.from({ length: 3 }, () => e("grammar:g", at(5), true, 3)),
  ];
  const trend = accuracyTrend(log, NOW)!;

  it("30칸 중 답한 날만 막대, 요약은 aria-label로", () => {
    const { getByRole, container } = render(<AccuracyTrend trend={trend} />);
    expect(container.querySelectorAll("[data-bar]")).toHaveLength(2);
    const label = getByRole("img").getAttribute("aria-label")!;
    expect(label).toContain("최근 30일 정답률 78%, 23개 답변, 2일 공부함.");
    expect(label).toContain("가장 낮은 날 12/15 69%.");
    expect(label).toContain("오늘 90%.");
  });

  it("과목은 5개 이상만, 단계별 두 줄", () => {
    const { container } = render(<AccuracyTrend trend={trend} />);
    const rows = [...container.querySelectorAll("li")].map((li) => li.textContent);
    expect(rows).toEqual([
      "30일 정답률78% · 23개",
      "한자90% · 10개",
      "단어60% · 10개",
      "새 카드 · 1–2단계60% · 10개",
      "익힌 카드 · 4–5단계90% · 10개",
    ]);
  });
});
