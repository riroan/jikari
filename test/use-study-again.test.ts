import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useStudyAgain } from "@/lib/use-study-again";

describe("useStudyAgain", () => {
  it("다시 학습한 카드는 3장 뒤에 끼워 넣고, 그때는 덱 위치를 넘기지 않는다", () => {
    const advance = vi.fn();
    const { result } = renderHook(() => useStudyAgain());
    act(() => result.current.judged("a", false, advance));
    expect(result.current.dueId).toBeNull();
    act(() => result.current.judged("b", true, advance));
    act(() => result.current.judged("c", true, advance));
    act(() => result.current.judged("d", true, advance));
    expect(advance).toHaveBeenCalledTimes(4);
    expect(result.current.dueId).toBe("a");
    act(() => result.current.judged("a", false, advance)); // 다시 본 카드는 한 번만
    expect(advance).toHaveBeenCalledTimes(4);
    expect(result.current.dueId).toBeNull();
  });
});
