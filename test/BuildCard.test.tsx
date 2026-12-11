import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { BuildCard } from "@/components/BuildCard";

afterEach(cleanup);

const item = { id: "x", markup: "わたしはがくせいです", chunks: ["わたしは", "がくせい", "です"], ko: "저는 학생입니다" };

describe("BuildCard 확인 버튼", () => {
  it("조각을 하나도 안 놓으면 확인이 꺼져 있고, 하나라도 놓고 모자라면 오답", () => {
    const onResolved = vi.fn();
    render(<BuildCard item={item} seed={1} onResolved={onResolved} />);
    const check = screen.getByRole("button", { name: "확인" });
    expect((check as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: item.chunks[0] }));
    expect((check as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(check);
    fireEvent.click(screen.getByRole("button", { name: "다음 문제" }));
    expect(onResolved).toHaveBeenCalledWith(false, false);
  });

  it("모르겠어요를 누르면 오답으로 정답을 보여 준다", () => {
    const onResolved = vi.fn();
    render(<BuildCard item={item} seed={1} onResolved={onResolved} />);
    fireEvent.click(screen.getByRole("button", { name: "모르겠어요 · 정답 보기" }));
    fireEvent.click(screen.getByRole("button", { name: "다음 문제" }));
    expect(onResolved).toHaveBeenCalledWith(false, false);
  });

  it("순서대로 다 놓으면 정답", () => {
    const onResolved = vi.fn();
    render(<BuildCard item={item} seed={1} onResolved={onResolved} />);
    for (const c of item.chunks) fireEvent.click(screen.getByRole("button", { name: c }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    fireEvent.click(screen.getByRole("button", { name: "다음 문제" }));
    expect(onResolved).toHaveBeenCalledWith(true, false);
  });

  it("오답이면 자리가 틀린 조각을 표시한다", () => {
    render(<BuildCard item={item} seed={1} onResolved={vi.fn()} />);
    for (const c of ["がくせい", "わたしは", "です"]) fireEvent.click(screen.getByRole("button", { name: c }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    expect(screen.getByRole("button", { name: "자리 틀림 がくせい" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "자리 틀림 わたしは" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "자리 틀림 です" })).toBeNull();
    expect(screen.getByText(/점선 조각이 자리가 달라요/)).toBeTruthy();
  });
});
