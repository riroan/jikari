import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { ForecastBars, forecastDayLabel } from "@/components/ForecastBars";

afterEach(() => cleanup());

// 2026-12-20 is a Sunday.
const NOW = new Date(2026, 11, 20, 10).getTime();

describe("ForecastBars", () => {
  it("labels: 오늘, 내일, then weekdays", () => {
    expect([0, 1, 2, 3, 6].map((i) => forecastDayLabel(NOW, i))).toEqual(["오늘", "내일", "화", "수", "토"]);
  });

  it("renders one column per day with counts and an accessible summary", () => {
    const { getByRole, container } = render(<ForecastBars days={[4, 0, 2, 0, 0, 1, 0]} now={NOW} />);
    const img = getByRole("img");
    expect(img.getAttribute("aria-label")).toBe(
      "복습 예보: 오늘 4장, 내일 0장, 화 2장, 수 0장, 목 0장, 금 1장, 토 0장",
    );
    // zero days are hairlines, not bars
    expect(container.querySelectorAll("[data-bar]")).toHaveLength(3);
  });

  it("tallest day gets the full bar height; today is full opacity", () => {
    const { container } = render(<ForecastBars days={[2, 8, 0, 0, 0, 0, 0]} now={NOW} />);
    const bars = container.querySelectorAll<HTMLElement>("[data-bar]");
    expect(bars[1].style.height).toBe("44px");
    expect(bars[0].style.opacity).toBe("1");
    expect(bars[1].style.opacity).toBe("0.55");
  });
});
