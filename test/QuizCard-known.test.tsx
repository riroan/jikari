import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { QuizCard } from "@/components/QuizCard";
import { useStore } from "@/lib/store";

afterEach(() => cleanup());
beforeEach(() => {
  useStore.setState({ learningStates: {} });
});

const choice = { mode: "choice" as const, choices: ["にち", "ひ", "じつ", "か"], correct: "にち" };
const known = () => screen.queryByRole("button", { name: "이미 잘 알아요 · 다시 안 보기" });

/** 페이지(vocab 등)와 같은 배선: 낮은 상자일 때만 onKnown, 누르면 markKnown + 세션 정답 + 넘김 (review 없음). */
function Harness({ cardId, review, record, advance }: {
  cardId: string;
  review: (ok: boolean) => void;
  record: (ok: boolean) => void;
  advance: () => void;
}) {
  const getBox = useStore((s) => s.getBox);
  const markKnown = useStore((s) => s.markKnown);
  return (
    <QuizCard
      question={<div>日</div>}
      input={choice}
      onResolved={(ok) => {
        review(ok);
        record(ok);
        advance();
      }}
      onKnown={
        getBox("vocab", cardId) > 2
          ? undefined
          : () => {
              markKnown("vocab", cardId);
              record(true);
              advance();
            }
      }
    />
  );
}

describe("QuizCard — 「이미 잘 알아요」 after a correct answer", () => {
  it("shows only after a correct answer when onKnown is given", () => {
    render(<QuizCard question={<div>日</div>} input={choice} onResolved={vi.fn()} onKnown={vi.fn()} />);
    expect(known()).toBeNull();
    fireEvent.click(screen.getByText("にち"));
    expect(known()).not.toBeNull();
  });

  it("is not shown after a wrong answer", () => {
    render(<QuizCard question={<div>日</div>} input={choice} onResolved={vi.fn()} onKnown={vi.fn()} />);
    fireEvent.click(screen.getByText("ひ"));
    expect(known()).toBeNull();
  });

  it("is not shown without onKnown (pages that don't opt in)", () => {
    render(<QuizCard question={<div>日</div>} input={choice} onResolved={vi.fn()} />);
    fireEvent.click(screen.getByText("にち"));
    expect(known()).toBeNull();
  });

  it("is not shown in typed mode", () => {
    render(
      <QuizCard
        question={<div>日</div>}
        input={{ mode: "typed", lang: "ja", acceptableAnswers: ["にち"] }}
        onResolved={vi.fn()}
        onKnown={vi.fn()}
      />,
    );
    const box = screen.getByRole("textbox");
    fireEvent.change(box, { target: { value: "にち" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(known()).toBeNull();
  });

  it("tapping marks the card known, counts it correct, advances — and never calls review / onResolved", () => {
    const review = vi.fn();
    const record = vi.fn();
    const advance = vi.fn();
    render(<Harness cardId="v1" review={review} record={record} advance={advance} />);
    fireEvent.click(screen.getByText("にち"));
    fireEvent.click(known()!);
    expect(review).not.toHaveBeenCalled();
    expect(record).toHaveBeenCalledWith(true);
    expect(advance).toHaveBeenCalledTimes(1);
    const st = useStore.getState().learningStates["vocab:v1"];
    expect(st?.box).toBe(5);
    // 카드는 다음 문제 상태로 돌아간다
    expect(known()).toBeNull();
    expect(screen.queryByRole("button", { name: "다음 문제" })).toBeNull();
  });

  it("is hidden for cards already in box 3+", () => {
    useStore.getState().markKnown("vocab", "v2"); // box 5
    render(<Harness cardId="v2" review={vi.fn()} record={vi.fn()} advance={vi.fn()} />);
    fireEvent.click(screen.getByText("にち"));
    expect(known()).toBeNull();
  });
});
