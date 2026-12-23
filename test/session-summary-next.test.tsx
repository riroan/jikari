import { expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SessionSummary } from "@/components/SessionSummary";

vi.mock("next/navigation", () => ({ usePathname: () => "/today" }));

const summary = { total: 2, correct: 2, accuracy: 100, bestStreak: 2, missed: [] };

test("nextLabel이 있으면 다음 단계 버튼 하나만 갈 곳으로 남는다", () => {
  const onNext = vi.fn();
  render(<SessionSummary summary={summary} onRetry={() => {}} onNext={onNext} nextLabel="새 카드 →" />);
  expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["새 카드 →"]);
  expect(screen.queryByText("홈으로")).toBeNull();
  fireEvent.click(screen.getByText("새 카드 →"));
  expect(onNext).toHaveBeenCalledOnce();
});
