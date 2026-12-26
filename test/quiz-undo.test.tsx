import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { QuizCard } from "@/components/QuizCard";
import { TypedChallengeCard } from "@/components/TypedChallengeCard";
import { useStore } from "@/lib/store";
import { MISSES_KEY } from "@/lib/misses";
import { REVIEW_LOG_KEY } from "@/lib/review-log";

beforeEach(() => {
  useStore.getState().reset();
  localStorage.clear();
});
afterEach(() => cleanup());

const choice = {
  mode: "choice" as const,
  choices: ["にち", "ひ", "じつ", "か"],
  correct: "にち",
};
const undoBtn = () => screen.queryByRole("button", { name: /답 되돌리기/ });
const clickNext = () => fireEvent.click(screen.getByRole("button", { name: "다음 문제" }));

/** 복습 차례가 된 것으로 돌린다 — 같은 날 다시 맞힌 답은 단계를 올리지 않으므로. */
const makeDue = (id: string) => {
  const states = useStore.getState().learningStates;
  const k = `vocab:${id}`;
  useStore.setState({ learningStates: { ...states, [k]: { ...states[k], nextDue: 1, lastReviewed: 1 } } });
};

describe("QuizCard — 실수로 누른 오답 되돌리기", () => {
  it("shows the undo button only after a wrong answer", () => {
    render(<QuizCard question={<div>日</div>} input={choice} onResolved={vi.fn()} />);
    expect(undoBtn()).toBeNull();
    fireEvent.click(screen.getByText("ひ"));
    const btn = undoBtn();
    expect(btn).not.toBeNull();
    expect(btn!.textContent).toContain("되돌리기");
  });

  it("does not offer undo on a correct answer", () => {
    render(<QuizCard question={<div>日</div>} input={choice} onResolved={vi.fn()} />);
    fireEvent.click(screen.getByText("にち"));
    expect(undoBtn()).toBeNull();
  });

  it("undo resets the card to unanswered: choices re-enabled, no feedback, nothing reported", () => {
    const onResolved = vi.fn();
    render(
      <QuizCard
        question={<div>日</div>}
        back={<div>BACK</div>}
        input={choice}
        onResolved={onResolved}
      />,
    );
    fireEvent.click(screen.getByText("ひ"));
    expect(screen.getByText("BACK")).toBeTruthy();
    fireEvent.click(undoBtn()!);

    expect(onResolved).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "다음 문제" })).toBeNull();
    expect(screen.queryByText("不正解")).toBeNull();
    expect(screen.queryByText("BACK")).toBeNull();
    expect(screen.getByText("日")).toBeTruthy();
    for (const c of choice.choices) {
      expect(screen.getByRole("button", { name: new RegExp(`^${c}$`) }).hasAttribute("disabled")).toBe(false);
    }
    expect(undoBtn()).toBeNull();

    // 다시 답하면 그 답 하나만 보고된다.
    fireEvent.click(screen.getByText("にち"));
    clickNext();
    expect(onResolved).toHaveBeenCalledTimes(1);
    expect(onResolved).toHaveBeenCalledWith(true);
  });

  it("can undo again if the retry is also wrong; the final wrong pick is what gets reported", () => {
    const onResolved = vi.fn();
    render(<QuizCard question={<div>日</div>} input={choice} onResolved={onResolved} />);
    fireEvent.click(screen.getByText("ひ"));
    fireEvent.click(undoBtn()!);
    fireEvent.click(screen.getByText("か"));
    clickNext();
    expect(onResolved).toHaveBeenCalledTimes(1);
    expect(onResolved).toHaveBeenCalledWith(false, "か");
  });

  it("button is gone after advancing (only the current answer is undoable)", () => {
    render(<QuizCard question={<div>日</div>} input={choice} onResolved={vi.fn()} />);
    fireEvent.click(screen.getByText("ひ"));
    clickNext();
    expect(undoBtn()).toBeNull();
  });

  it("typed mode: undo re-enables an empty input", () => {
    const onResolved = vi.fn();
    render(
      <QuizCard
        question={<div>日</div>}
        input={{ mode: "typed", acceptableAnswers: ["にち"], lang: "ja" }}
        onResolved={onResolved}
      />,
    );
    const input = screen.getByLabelText("読み入력") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "bogus" } });
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
    expect(input.disabled).toBe(true);
    fireEvent.click(undoBtn()!);
    expect(input.disabled).toBe(false);
    expect(input.value).toBe("");
    expect(screen.queryByText(/입력:/)).toBeNull();
    fireEvent.change(input, { target: { value: "nichi" } });
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
    clickNext();
    expect(onResolved).toHaveBeenCalledTimes(1);
    expect(onResolved).toHaveBeenCalledWith(true);
  });

  it("a hinted answer stays unpromotable after undo", () => {
    const onResolved = vi.fn();
    render(
      <QuizCard
        question={<div>日</div>}
        input={{ mode: "typed", acceptableAnswers: ["にち"], lang: "ja" }}
        onResolved={onResolved}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /힌트/ }));
    const input = screen.getByLabelText("読み入력");
    fireEvent.change(input, { target: { value: "bogus" } });
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
    fireEvent.click(undoBtn()!);
    fireEvent.change(input, { target: { value: "nichi" } });
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
    clickNext();
    expect(onResolved).toHaveBeenCalledWith(false);
  });
});

describe("store — an undone answer never reaches review()", () => {
  // 페이지와 같은 배선: onResolved 안에서 review() + recordQuizResult().
  const wire = () => (ok: boolean) => {
    useStore.getState().review("vocab", "v-1", ok, "choice", 1);
    useStore.getState().recordQuizResult("vocab", ok);
  };

  it("leaves learning state, heatmap, points, rating, quiz stats, miss note and review log untouched", () => {
    useStore.getState().review("vocab", "v-1", true); // 기존 진행 (box 2)
    const before = useStore.getState().snapshotForUndo();
    const statsBefore = useStore.getState().quizStats;
    const missesBefore = localStorage.getItem(MISSES_KEY);
    const logBefore = localStorage.getItem(REVIEW_LOG_KEY);

    render(<QuizCard question={<div>日</div>} input={choice} onResolved={wire()} />);
    fireEvent.click(screen.getByText("ひ"));
    fireEvent.click(undoBtn()!);

    const s = useStore.getState();
    expect(s.learningStates).toBe(before.learningStates);
    expect(s.heatmap).toBe(before.heatmap);
    expect(s.progression).toBe(before.progression);
    expect(s.ratings).toBe(before.ratings);
    expect(s.currentStreak).toBe(before.currentStreak);
    expect(s.lastActiveAt).toBe(before.lastActiveAt);
    expect(s.quizStats).toBe(statsBefore);
    expect(localStorage.getItem(MISSES_KEY)).toBe(missesBefore);
    expect(localStorage.getItem(REVIEW_LOG_KEY)).toBe(logBefore);
  });

  it("the retried answer is recorded exactly once (box advances, no wrong tally)", () => {
    useStore.getState().review("vocab", "v-1", true);
    makeDue("v-1");
    const box = useStore.getState().learningStates["vocab:v-1"].box;

    render(<QuizCard question={<div>日</div>} input={choice} onResolved={wire()} />);
    fireEvent.click(screen.getByText("ひ"));
    fireEvent.click(undoBtn()!);
    fireEvent.click(screen.getByText("にち"));
    clickNext();

    const s = useStore.getState();
    expect(s.learningStates["vocab:v-1"].box).toBe(box + 1);
    expect(s.quizStats.vocab).toEqual({ correct: 1, wrong: 0 });
    const log = JSON.parse(localStorage.getItem(REVIEW_LOG_KEY) ?? "[]") as { ok: boolean }[];
    expect(log.map((e) => e.ok)).toEqual([true, true]);
  });
});

describe("TypedChallengeCard (활용) — 오답 되돌리기", () => {
  const props = {
    acceptableAnswers: ["たべて"],
    categoryLabel: "동사",
    formLabelKo: "て형",
    formLabelJp: "て形",
    hero: "食べる",
    heroFontSizePx: 64,
    groupLabelKo: "1단",
    groupLabelJp: "一段",
  };

  it("undo after a wrong answer lets the same form be answered again", () => {
    const onResolved = vi.fn();
    render(<TypedChallengeCard {...props} onResolved={onResolved} />);
    const input = screen.getByLabelText("活用形 입력") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "たべた" } });
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
    fireEvent.click(undoBtn()!);
    expect(onResolved).not.toHaveBeenCalled();
    expect(input.disabled).toBe(false);
    expect(screen.queryByText("다음 →")).toBeNull();
    fireEvent.change(input, { target: { value: "たべて" } });
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
    fireEvent.click(screen.getByText("다음 →"));
    expect(onResolved).toHaveBeenCalledTimes(1);
    expect(onResolved).toHaveBeenCalledWith(true);
  });

  it("no undo on a correct answer", () => {
    render(<TypedChallengeCard {...props} onResolved={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("活用形 입력"), { target: { value: "たべて" } });
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
    expect(undoBtn()).toBeNull();
  });
});
