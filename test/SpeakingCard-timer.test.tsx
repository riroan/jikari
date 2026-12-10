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
    expect(onResolved).toHaveBeenCalledWith(false, false);
  });

  it("제한 시간이 없으면(듣기의 말하기 탭) 타이머도 자동 공개도 없다", () => {
    render(<SpeakingCard card={card} reading="ちょっとまってください" onResolved={() => {}} />);
    tick(30);
    expect(screen.queryByText(/초 안에/)).toBeNull();
    expect(screen.queryByRole("button", { name: "다음 문제" })).toBeNull();
  });
});

describe("SpeakingCard — 같은 상황에 통하는 다른 표현", () => {
  class FakeRec {
    static last: FakeRec | null = null;
    lang = "";
    interimResults = false;
    maxAlternatives = 1;
    onresult: ((e: { results: { transcript: string }[][] }) => void) | null = null;
    onerror = null;
    onend = null;
    start() {
      FakeRec.last = this;
    }
    abort() {}
  }

  it("묶음의 다른 표현을 정확히 말하면 정답으로 받는다", async () => {
    const { useCardsStore } = await import("@/lib/cards-store");
    const sv001: ExpressionCard = {
      id: "sv001",
      situation_ko: "소리가 잘 안 들렸다고 말할 때",
      expression_jp: "すみません、聞き取れませんでした。",
      ruby: "すみません、{聞|き}き{取|と}れませんでした。",
      register: "polite",
      translation_ko: "죄송해요, 못 알아들었어요",
    };
    const e032: ExpressionCard = {
      id: "e032",
      situation_ko: "잘 못 들었을 때",
      expression_jp: "もう一度お願いします。",
      ruby: "もう{一度|いちど}お{願|ねが}いします。",
      register: "polite",
      translation_ko: "한 번 더 부탁해요",
    };
    useCardsStore.setState({ expressions: [sv001, e032], expressionById: new Map([["sv001", sv001], ["e032", e032]]) });
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRec;
    const onResolved = vi.fn();
    render(<SpeakingCard card={sv001} reading="すみませんききとれませんでした" onResolved={onResolved} />);
    fireEvent.click(screen.getByRole("button", { name: "말하기" }));
    act(() => FakeRec.last!.onresult!({ results: [[{ transcript: "もう一度お願いします" }]] }));
    expect(screen.getByText("그 말도 통해요")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "다음 문제" }));
    expect(onResolved).toHaveBeenCalledWith(true, true); // 음성으로 확인
    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
  });
});

describe("SpeakingCard — 대안 표현 안내", () => {
  it("공개 화면에 같은 상황의 다른 표현을 보여 준다", async () => {
    const { useCardsStore } = await import("@/lib/cards-store");
    const e032: ExpressionCard = { id: "e032", situation_ko: "잘 못 들었을 때", expression_jp: "もう一度お願いします。", ruby: "もう{一度|いちど}お{願|ねが}いします。", register: "polite", translation_ko: "한 번 더 부탁해요" };
    const sv001: ExpressionCard = { ...card, id: "sv001", expression_jp: "すみません、聞き取れませんでした。", ruby: undefined };
    useCardsStore.setState({ expressionById: new Map([["sv001", sv001], ["e032", e032]]) });
    render(<SpeakingCard card={sv001} reading="すみませんききとれませんでした" onResolved={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
    // 후리가나(ruby)가 섞여 textContent는 「もう一度いちどお願ねがいします。」 꼴
    const block = screen.getByText("같은 상황에서 이런 말도 써요").parentElement!;
    expect(block.textContent).toMatch(/もう一度.*いします。/);
    expect(block.textContent).toContain("한 번 더 부탁해요");
  });
});

describe("SpeakingCard — 사용 노트", () => {
  it("정답 공개 화면에 표현의 사용 노트를 보여 준다", () => {
    render(<SpeakingCard card={{ ...card, note_ko: "회화에서 자연스러운 말이에요" }} reading="ちょっとまってください" onResolved={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
    expect(screen.getByText("회화에서 자연스러운 말이에요")).toBeDefined();
  });
});
