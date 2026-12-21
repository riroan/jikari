import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import { CardNote } from "@/components/CardNote";
import { QuizCard, AUTO_NEXT_KEY, AUTO_NEXT_MS } from "@/components/QuizCard";
import { StudyCard } from "@/components/StudyCard";
import { TypedChallengeCard } from "@/components/TypedChallengeCard";
import { MEMOS_KEY, loadMemos } from "@/lib/memos";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

const seed = (key: string, text: string) => localStorage.setItem(MEMOS_KEY, JSON.stringify([{ key, text, at: 1 }]));
const area = () => screen.getByLabelText("내 메모") as HTMLTextAreaElement;

describe("CardNote", () => {
  it("no note: only a quiet 「메모 쓰기」 action; writing + 저장 stores it and shows the block", () => {
    render(<CardNote cardKey="vocab:v1" />);
    expect(screen.queryByText("내 메모")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "메모 쓰기" }));
    expect(document.activeElement).toBe(area());
    fireEvent.change(area(), { target: { value: "  책 = 本 \n두 번째 줄 " } });
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(loadMemos()).toEqual([expect.objectContaining({ key: "vocab:v1", text: "책 = 本\n두 번째 줄" })]);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("내 메모")).toBeTruthy();
    expect(screen.getByText(/책 = 本/).getAttribute("lang")).toBe("ko");
    expect(screen.getByRole("button", { name: "메모 고치기" })).toBeTruthy();
  });

  it("고치기 opens prefilled; 취소 and Esc keep the old note", () => {
    seed("kanji:日", "해");
    render(<CardNote cardKey="kanji:日" />);
    fireEvent.click(screen.getByRole("button", { name: "메모 고치기" }));
    expect(area().value).toBe("해");
    fireEvent.change(area(), { target: { value: "달" } });
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    expect(screen.getByText("해")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "메모 고치기" }));
    fireEvent.change(area(), { target: { value: "달" } });
    fireEvent.keyDown(area(), { key: "Escape" });
    expect(screen.getByText("해")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "메모 고치기" }));
    expect(loadMemos()[0].text).toBe("해");
  });

  it("saving empty deletes the note; Ctrl+Enter saves", () => {
    seed("kanji:日", "해");
    render(<CardNote cardKey="kanji:日" />);
    fireEvent.click(screen.getByRole("button", { name: "메모 고치기" }));
    fireEvent.change(area(), { target: { value: "   " } });
    expect(screen.getByText("비워서 저장하면 지워져요")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(loadMemos()).toEqual([]);
    expect(screen.getByRole("button", { name: "메모 쓰기" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "메모 쓰기" }));
    fireEvent.change(area(), { target: { value: "날 일" } });
    fireEvent.keyDown(area(), { key: "Enter", ctrlKey: true });
    expect(loadMemos()[0].text).toBe("날 일");
  });

  it("shows only this card's note", () => {
    seed("vocab:v2", "다른 카드");
    render(<CardNote cardKey="vocab:v1" />);
    expect(screen.queryByText("다른 카드")).toBeNull();
  });
});

describe("QuizCard + 내 메모", () => {
  const choice = { mode: "choice" as const, choices: ["a", "b"], correct: "a" };

  it("appears only after answering; typing Space/Enter in it never advances", () => {
    vi.useFakeTimers();
    const onResolved = vi.fn();
    render(<QuizCard question={<div>Q</div>} input={choice} memoKey="vocab:v1" onResolved={onResolved} />);
    expect(screen.queryByRole("button", { name: "메모 쓰기" })).toBeNull();
    fireEvent.click(screen.getByText("b"));
    act(() => vi.advanceTimersByTime(500)); // past the keyboard grace period
    fireEvent.click(screen.getByRole("button", { name: "메모 쓰기" }));
    fireEvent.keyDown(area(), { key: " " });
    fireEvent.keyDown(area(), { key: "Enter" });
    fireEvent.keyDown(area(), { key: "1" });
    expect(onResolved).not.toHaveBeenCalled();
    fireEvent.change(area(), { target: { value: "b가 아니라 a" } });
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    expect(screen.getByTestId("quiz-tail").textContent).toContain("b가 아니라 a");
    // Outside the textarea the shortcut still works.
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onResolved).toHaveBeenCalledWith(false, "b");
  });

  it("Space/Enter from any other text field is ignored too (window-level guard)", () => {
    vi.useFakeTimers();
    const onResolved = vi.fn();
    render(
      <>
        <textarea aria-label="other" />
        <QuizCard question={<div>Q</div>} input={choice} onResolved={onResolved} />
      </>,
    );
    fireEvent.click(screen.getByText("a"));
    act(() => vi.advanceTimersByTime(500));
    fireEvent.keyDown(screen.getByLabelText("other"), { key: "Enter" });
    expect(onResolved).not.toHaveBeenCalled();
  });

  it("auto-next waits while the note is being written", () => {
    localStorage.setItem(AUTO_NEXT_KEY, "on");
    vi.useFakeTimers();
    const onResolved = vi.fn();
    render(<QuizCard question={<div>Q</div>} input={choice} memoKey="vocab:v1" onResolved={onResolved} />);
    fireEvent.click(screen.getByText("a"));
    fireEvent.click(screen.getByRole("button", { name: "메모 쓰기" }));
    act(() => vi.advanceTimersByTime(AUTO_NEXT_MS * 4));
    expect(onResolved).not.toHaveBeenCalled();
  });
});

describe("StudyCard + 내 메모", () => {
  it("graded card shows the note action; ←/→/1/2 typed in the note do nothing", async () => {
    const { useStore } = await import("@/lib/store");
    useStore.getState().reset();
    seed("kanji:語", "말씀 어");
    const onNext = vi.fn();
    const onPrev = vi.fn();
    render(
      <StudyCard body={<div>語</div>} position={1} total={3} onPrev={onPrev} onNext={onNext} grade={{ mode: "kanji", cardId: "語" }} />,
    );
    expect(screen.getByText("말씀 어")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "메모 고치기" }));
    for (const key of ["ArrowRight", "ArrowLeft", "1", "2"]) fireEvent.keyDown(area(), { key });
    expect(onNext).not.toHaveBeenCalled();
    expect(onPrev).not.toHaveBeenCalled();
    expect(useStore.getState().learningStates["kanji:語"]).toBeUndefined();
  });

  it("ungraded study cards (no cardKey) show no note", () => {
    render(<StudyCard body={<div>x</div>} position={1} total={2} onPrev={vi.fn()} onNext={vi.fn()} />);
    expect(screen.queryByTestId("card-note")).toBeNull();
  });
});

describe("TypedChallengeCard keyboard guard", () => {
  it("Enter inside a text field does not advance", () => {
    vi.useFakeTimers();
    const onResolved = vi.fn();
    render(
      <>
        <textarea aria-label="other" />
        <TypedChallengeCard
          acceptableAnswers={["たべて"]}
          categoryLabel="活用"
          formLabelKo="て형"
          formLabelJp="て形"
          hero="食べる"
          heroFontSizePx={96}
          groupLabelKo="2그룹"
          groupLabelJp="一段"
          onResolved={onResolved}
        />
      </>,
    );
    const input = screen.getAllByRole("textbox").find((el) => el.getAttribute("aria-label") !== "other")!;
    fireEvent.change(input, { target: { value: "たべて" } });
    fireEvent.keyDown(input, { key: "Enter" });
    act(() => vi.advanceTimersByTime(500));
    fireEvent.keyDown(screen.getByLabelText("other"), { key: "Enter" });
    expect(onResolved).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onResolved).toHaveBeenCalledWith(true);
  });
});
