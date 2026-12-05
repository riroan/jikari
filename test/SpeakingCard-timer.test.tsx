import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import { SpeakingCard } from "@/components/SpeakingCard";
import type { ExpressionCard } from "@/lib/types";

const card: ExpressionCard = {
  id: "sv001",
  situation_ko: "못 알아들었을 때",
  expression_jp: "ちょっと待ってください。",
  ruby: "ちょっと{待|ま}ってください。",
  register: "polite",
  translation_ko: "잠깐만 기다려 주세요",
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const tick = (n: number) => {
  for (let i = 0; i < n; i++) act(() => void vi.advanceTimersByTime(1000));
};

describe("SpeakingCard — 제한 시간", () => {
  it("시간 안에 아무것도 안 하면 '시간 초과'로 공개되고 오답 처리", () => {
    const onResolved = vi.fn();
    render(<SpeakingCard card={card} reading="ちょっとまってください" timeLimit={3} onResolved={onResolved} />);
    expect(screen.getByText("3초 안에 말하기 시작")).toBeDefined();
    tick(3);
    expect(screen.getByText("시간 초과")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "다음 문제" }));
    expect(onResolved).toHaveBeenCalledWith(false);
  });

  it("제한 시간이 없으면(듣기의 말하기 탭) 타이머도 자동 공개도 없다", () => {
    render(<SpeakingCard card={card} reading="ちょっとまってください" onResolved={() => {}} />);
    tick(30);
    expect(screen.queryByText(/초 안에/)).toBeNull();
    expect(screen.queryByRole("button", { name: "다음 문제" })).toBeNull();
  });
});
