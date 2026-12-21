import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import { DictationCard } from "@/components/DictationCard";
import { BuildCard } from "@/components/BuildCard";
import { WriteCard } from "@/components/WriteCard";
import { SpeakingCard } from "@/components/SpeakingCard";
import { ReadingCard } from "@/components/ReadingCard";
import { MEMOS_KEY } from "@/lib/memos";
import type { ExpressionCard } from "@/lib/types";

/*
 * QuizCard 밖의 연습 카드들 (받아쓰기·조립·작문·말하기·음독):
 * - 기록은 「다음 →」(onResolved) 때만이라 잘못 누른 오답은 되돌리기로 답하기 전으로 돌아간다.
 * - 「내 메모」는 정답을 연 뒤에만 보인다.
 */

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const undoBtn = () => screen.queryByRole("button", { name: /답 되돌리기/ });
const noteUi = () => screen.queryByTestId("card-note");
const next = () => fireEvent.click(screen.getByRole("button", { name: "다음 문제" }));
const seedMemo = (key: string, text: string) =>
  localStorage.setItem(MEMOS_KEY, JSON.stringify([{ key, text, at: 1 }]));

describe("DictationCard", () => {
  const item = { markup: "{駅|えき}", ko: "역" };
  const type = (v: string) => {
    fireEvent.change(screen.getByLabelText("들은 말 입력"), { target: { value: v } });
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
  };
  const renderCard = (onResolved = vi.fn()) =>
    render(
      <DictationCard item={item} reading="えき" prompt={<p>듣기</p>} memoKey="listening:dictw:v1" onResolved={onResolved} />,
    );

  it("wrong → undo resets to unanswered without reporting; the retry is what gets reported", () => {
    const onResolved = vi.fn();
    renderCard(onResolved);
    type("あさ");
    fireEvent.click(undoBtn()!);
    expect(onResolved).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "다음 문제" })).toBeNull();
    expect((screen.getByLabelText("들은 말 입력") as HTMLInputElement).disabled).toBe(false);
    type("えき");
    expect(undoBtn()).toBeNull();
    next();
    expect(onResolved).toHaveBeenCalledTimes(1);
    expect(onResolved).toHaveBeenCalledWith(true);
  });

  it("note hidden before the answer, shown after", () => {
    seedMemo("listening:dictw:v1", "에키 = 역");
    renderCard();
    expect(noteUi()).toBeNull();
    expect(screen.queryByText("에키 = 역")).toBeNull();
    type("えき");
    expect(screen.getByText("에키 = 역")).toBeTruthy();
  });
});

describe("BuildCard", () => {
  const item = { id: "x", markup: "わたしはがくせいです", chunks: ["わたしは", "がくせい", "です"], ko: "저는 학생입니다" };

  it("wrong 확인 → undo keeps the placed tiles and reports nothing; fixing it reports correct", () => {
    const onResolved = vi.fn();
    render(<BuildCard item={item} seed={1} memoKey="sentence:x" onResolved={onResolved} />);
    fireEvent.click(screen.getByRole("button", { name: "わたしは" }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    fireEvent.click(undoBtn()!);
    expect(onResolved).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "다음 문제" })).toBeNull();
    expect(screen.getByRole("button", { name: "빼기 わたしは" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "がくせい" }));
    fireEvent.click(screen.getByRole("button", { name: "です" }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    expect(undoBtn()).toBeNull();
    next();
    expect(onResolved).toHaveBeenCalledTimes(1);
    expect(onResolved).toHaveBeenCalledWith(true, false);
  });

  it("「모르겠어요」 is deliberate: no undo", () => {
    render(<BuildCard item={item} seed={1} onResolved={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "모르겠어요 · 정답 보기" }));
    expect(undoBtn()).toBeNull();
  });

  it("note hidden before the answer, shown after", () => {
    render(<BuildCard item={item} seed={1} memoKey="sentence:x" onResolved={vi.fn()} />);
    expect(noteUi()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "모르겠어요 · 정답 보기" }));
    expect(screen.getByRole("button", { name: "메모 쓰기" })).toBeTruthy();
  });
});

describe("WriteCard", () => {
  const item = { id: "x", markup: "{駅|えき}に{行|い}きます。", chunks: [], ko: "역에 갑니다." };
  const type = (v: string) => {
    fireEvent.change(screen.getByLabelText("일본어 문장 입력"), { target: { value: v } });
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
  };

  it("wrong → undo resets without reporting; the retry is what gets reported", () => {
    const onResolved = vi.fn();
    render(<WriteCard item={item} memoKey="sentence:x" onResolved={onResolved} />);
    type("今日は雨です");
    fireEvent.click(undoBtn()!);
    expect(onResolved).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "다음 문제" })).toBeNull();
    type("駅に行きます");
    expect(undoBtn()).toBeNull();
    next();
    expect(onResolved).toHaveBeenCalledTimes(1);
    expect(onResolved).toHaveBeenCalledWith(true, false);
  });

  it("「모르겠어요」 and an overridden answer get no undo", () => {
    render(<WriteCard item={item} onResolved={vi.fn()} />);
    type("今日は雨です");
    fireEvent.click(screen.getByText("내 답도 맞아요"));
    expect(undoBtn()).toBeNull();
    cleanup();
    render(<WriteCard item={item} onResolved={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "모르겠어요 · 정답 보기" }));
    expect(undoBtn()).toBeNull();
  });

  it("note hidden before the answer, shown after", () => {
    render(<WriteCard item={item} memoKey="sentence:x" onResolved={vi.fn()} />);
    expect(noteUi()).toBeNull();
    type("駅に行きます");
    expect(screen.getByRole("button", { name: "메모 쓰기" })).toBeTruthy();
  });
});

describe("SpeakingCard", () => {
  const card: ExpressionCard = {
    id: "sv001",
    situation_ko: "못 알아들었을 때",
    expression_jp: "ちょっと待ってください。",
    ruby: "ちょっと{待|ま}ってください。",
    register: "polite",
    translation_ko: "잠깐만 기다려 주세요",
  };

  it("mis-tapped 건너뛰기 → undo back to the prompt, timer stopped, nothing reported", () => {
    vi.useFakeTimers();
    const onResolved = vi.fn();
    render(<SpeakingCard card={card} reading="ちょっとまってください" timeLimit={5} memoKey="expression:sv001" onResolved={onResolved} />);
    fireEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
    fireEvent.click(undoBtn()!);
    expect(onResolved).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "다음 문제" })).toBeNull();
    expect(screen.queryByText(/초 안에 말하기 시작/)).toBeNull();
    // 시간은 다시 재지 않는다 — 기다려도 자동 공개되지 않는다
    for (let i = 0; i < 10; i++) act(() => void vi.advanceTimersByTime(1000));
    expect(screen.queryByRole("button", { name: "다음 문제" })).toBeNull();
    expect(screen.getByRole("button", { name: "건너뛰기" })).toBeTruthy();
  });

  it("time-out miss gets no undo", () => {
    vi.useFakeTimers();
    render(<SpeakingCard card={card} reading="ちょっとまってください" timeLimit={2} onResolved={vi.fn()} />);
    for (let i = 0; i < 2; i++) act(() => void vi.advanceTimersByTime(1000));
    expect(screen.getByText("시간 초과")).toBeTruthy();
    expect(undoBtn()).toBeNull();
  });

  it("note hidden before the answer, shown after", () => {
    seedMemo("expression:sv001", "춋토 맛테");
    render(<SpeakingCard card={card} reading="ちょっとまってください" memoKey="expression:sv001" onResolved={vi.fn()} />);
    expect(noteUi()).toBeNull();
    expect(screen.queryByText("춋토 맛테")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
    expect(screen.getByText("춋토 맛테")).toBeTruthy();
  });
});

describe("ReadingCard", () => {
  const item = { id: "s1", markup: "{駅|えき}に{行|い}きます。", ko: "역에 갑니다." };

  it("note hidden before 정답 확인, shown after (self-graded 틀렸어요 reports at once, so no undo)", () => {
    seedMemo("sentence:s1", "에키니 이키마스");
    render(<ReadingCard item={item} memoKey="sentence:s1" onResolved={vi.fn()} />);
    expect(noteUi()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "정답 확인" }));
    expect(screen.getByText("에키니 이키마스")).toBeTruthy();
    expect(undoBtn()).toBeNull();
  });
});
