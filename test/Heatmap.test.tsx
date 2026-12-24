import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup, fireEvent } from "@testing-library/react";
import { Heatmap, monthLabels } from "@/components/Heatmap";

afterEach(() => {
  cleanup();
});

// Anchor everything to a known date so cell keys are deterministic.
// 2026-05-10 13:00:00 local — same date the project's currentDate hint uses.
const NOW = new Date(2026, 4, 10, 13, 0, 0).getTime();

describe("Heatmap", () => {
  it("columns are calendar weeks: starts on a Sunday and stops at today", () => {
    // 2026-05-10 is a Sunday → the last column holds today only.
    const { container } = render(<Heatmap data={{}} now={NOW} weeks={4} />);
    const cells = container.querySelectorAll("time");
    expect(cells).toHaveLength(3 * 7 + 1);
    expect(cells[0].getAttribute("datetime")).toBe("2026-04-19");
    cleanup();
    // Wednesday → 4 days in the last column.
    const wed = render(<Heatmap data={{}} now={new Date(2026, 4, 13, 13).getTime()} weeks={4} />);
    expect(wed.container.querySelectorAll("time")).toHaveLength(3 * 7 + 4);
  });

  it("month labels sit on the column where the month changes, without crowding", () => {
    const week = (y: number, m: number, d: number, n: number) =>
      Array.from({ length: n * 7 }, (_, i) => ({ date: new Date(y, m, d + i) }));
    expect(monthLabels(week(2026, 3, 5, 6))).toEqual([{ col: 0, label: "4월" }, { col: 4, label: "5월" }]);
    // 첫 달이 한 열뿐이면 다음 이름과 겹치므로 뺀다
    expect(monthLabels(week(2026, 3, 26, 5))).toEqual([{ col: 1, label: "5월" }]);
  });

  it("today's cell carries an outline", () => {
    const { container } = render(<Heatmap data={{}} now={NOW} weeks={2} />);
    // generateCells pushes today last, so the final cell is "today".
    const cells = container.querySelectorAll("time");
    const today = cells[cells.length - 1] as HTMLElement;
    expect(today.style.outline).toContain("var(--fg)");
  });

  it("non-today cells have no outline", () => {
    const { container } = render(<Heatmap data={{}} now={NOW} weeks={2} />);
    const cells = container.querySelectorAll("time");
    const yesterday = cells[cells.length - 2] as HTMLElement;
    expect(yesterday.style.outline).toBe("");
  });

  it("aria-label uses Korean — 학습 없음 for empty days", () => {
    const { container } = render(<Heatmap data={{}} now={NOW} weeks={2} />);
    const cells = Array.from(container.querySelectorAll("time"));
    // Today's cell prefixes with "오늘 ", non-today doesn't.
    const yesterday = cells[cells.length - 2] as HTMLElement;
    expect(yesterday.getAttribute("aria-label")).toContain("학습 없음");
    expect(yesterday.getAttribute("aria-label")).not.toContain("오늘");
  });

  it("aria-label uses Korean — N장 for active days", () => {
    const data = { "2026-05-10": 5, "2026-05-09": 3 };
    const { container } = render(<Heatmap data={data} now={NOW} weeks={2} />);
    const cells = Array.from(container.querySelectorAll("time"));
    const today = cells[cells.length - 1] as HTMLElement;
    const yesterday = cells[cells.length - 2] as HTMLElement;
    expect(today.getAttribute("aria-label")).toContain("오늘");
    expect(today.getAttribute("aria-label")).toContain("5장");
    expect(yesterday.getAttribute("aria-label")).toContain("3장");
  });

  it("section role=list with grid-aria-label", () => {
    const { container } = render(<Heatmap data={{}} now={NOW} weeks={3} />);
    const grid = container.querySelector('[role="list"]');
    expect(grid?.getAttribute("aria-label")).toContain("3주");
  });

  it("does not apply an outline on any cell when 'now' lands outside the rendered window", () => {
    // weeks=1 = last 7 days; pass 'now' as today but pretend 'data' is empty.
    const { container } = render(<Heatmap data={{}} now={NOW} weeks={2} />);
    const cells = container.querySelectorAll("time");
    let outlined = 0;
    for (const c of cells) {
      if ((c as HTMLElement).style.outline) outlined++;
    }
    // Exactly one cell ('today') should be outlined.
    expect(outlined).toBe(1);
  });

  describe("detail readout", () => {
    const readout = (c: HTMLElement) => c.querySelector('[data-testid="heatmap-readout"]')?.textContent ?? "";

    it("defaults to today with date, weekday and count", () => {
      const { container } = render(<Heatmap data={{ "2026-05-10": 5 }} now={NOW} weeks={2} />);
      // 2026-05-10 is a Sunday.
      expect(readout(container)).toBe("5월 10일 (일) 오늘 · 5장");
    });

    it("says 학습 없음 for an empty day", () => {
      const { container } = render(<Heatmap data={{}} now={NOW} weeks={2} />);
      expect(readout(container)).toContain("학습 없음");
    });

    it("tap/click on a cell pins it in the readout", () => {
      const { container } = render(<Heatmap data={{ "2026-05-08": 23 }} now={NOW} weeks={2} />);
      const cells = container.querySelectorAll("time");
      fireEvent.click(cells[cells.length - 3]);
      expect(readout(container)).toBe("5월 8일 (금) · 23장");
      expect(cells[cells.length - 3].getAttribute("data-selected")).toBe("true");
    });

    it("mouse hover previews, leaving the grid restores the pinned day", () => {
      const { container } = render(<Heatmap data={{ "2026-05-09": 3 }} now={NOW} weeks={2} />);
      const cells = container.querySelectorAll("time");
      fireEvent.pointerEnter(cells[cells.length - 2], { pointerType: "mouse" });
      expect(readout(container)).toContain("5월 9일 (토)");
      fireEvent.pointerLeave(container.querySelector('[role="list"]')!);
      expect(readout(container)).toContain("5월 10일");
    });

    it("roving tabindex: one tab stop (today), arrow keys move selection", () => {
      const { container } = render(<Heatmap data={{}} now={NOW} weeks={3} />);
      const cells = Array.from(container.querySelectorAll("time"));
      expect(cells.filter((c) => c.tabIndex === 0)).toHaveLength(1);
      expect(cells[cells.length - 1].tabIndex).toBe(0);
      fireEvent.keyDown(cells[cells.length - 1], { key: "ArrowUp" });
      expect(readout(container)).toContain("5월 9일");
      expect(document.activeElement).toBe(cells[cells.length - 2]);
      fireEvent.keyDown(cells[cells.length - 2], { key: "ArrowLeft" });
      expect(readout(container)).toContain("5월 2일");
    });
  });
});
