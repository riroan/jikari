import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { useStore } from "@/lib/store";
import {
  KNOWN_INTERVAL_DAYS,
  getTodayQueue,
  isResting,
  markKnown,
  newLearningState,
  restingIds,
  advance,
  withoutResting,
  withoutRestingBy,
} from "@/lib/srs";
import { buildReviewDeck } from "@/lib/review-deck";
import { loadReviewLog } from "@/lib/review-log";
import { toLocalDateKey } from "@/lib/heatmap";
import { StudyCard } from "@/components/StudyCard";

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  useStore.getState().reset();
  localStorage.clear();
});
afterEach(() => cleanup());

describe("srs.markKnown", () => {
  it("puts a new card straight into box 5 with the longest interval", () => {
    const now = 1_000_000_000_000;
    const s = markKnown(newLearningState("vocab", "v1", now), now);
    expect(s.box).toBe(5);
    expect(s.nextDue).toBe(now + KNOWN_INTERVAL_DAYS * DAY);
    expect(s.lastReviewed).toBe(now);
    expect(isResting(s, now)).toBe(true);
    expect(isResting(s, s.nextDue)).toBe(false);
  });

  it("leaves both new and due queues until nextDue", () => {
    const now = 1_000_000_000_000;
    const known = markKnown(newLearningState("kanji", "語", now), now);
    const fresh = newLearningState("kanji", "金", now);
    const q = getTodayQueue([known, fresh], now + DAY);
    expect(q.new.map((s) => s.cardId)).toEqual(["金"]);
    expect(q.due).toHaveLength(0);
    // 180일 뒤에는 복습으로 돌아온다
    expect(getTodayQueue([known], known.nextDue).due).toHaveLength(1);
  });

  it("withoutResting drops resting cards, but never empties the deck", () => {
    const now = 1_000_000_000_000;
    const states = {
      "vocab:a": markKnown(newLearningState("vocab", "a", now), now),
      "kanji:b": markKnown(newLearningState("kanji", "b", now), now),
    };
    const resting = restingIds(states, "vocab", now);
    expect([...resting]).toEqual(["a"]);
    expect(withoutResting(["a", "b", "c"], resting)).toEqual(["b", "c"]);
    expect(withoutResting(["a"], resting)).toEqual(["a"]);
  });

  it("withoutRestingBy (quiz / mix / chapter decks) uses the same rule and fallback", () => {
    const now = 1_000_000_000_000;
    const states: Record<string, ReturnType<typeof newLearningState>> = {
      a: markKnown(newLearningState("vocab", "a", now), now),
      b: advance(newLearningState("vocab", "b", now), true, now), // box 2: 남는다
    };
    expect(withoutRestingBy(["a", "b", "c"], (id) => states[id], now + DAY)).toEqual(["b", "c"]);
    expect(withoutRestingBy(["a"], (id) => states[id], now + DAY)).toEqual(["a"]);
    // 180일이 지나면 다시 덱에 들어온다
    expect(withoutRestingBy(["a", "b"], (id) => states[id], states.a.nextDue)).toEqual(["a", "b"]);
  });

  it("a correct answer at the 180-day check keeps the 180-day interval", () => {
    const now = 1_000_000_000_000;
    const known = markKnown(newLearningState("vocab", "v", now), now);
    const checked = advance(known, true, known.nextDue);
    expect(checked.box).toBe(5);
    expect(Math.abs(checked.nextDue - known.nextDue - KNOWN_INTERVAL_DAYS * DAY)).toBeLessThan(DAY);
  });
});

describe("store.markKnown", () => {
  it("counts toward today but is not an answer (no review log / quiz stats / rating / points)", () => {
    const before = useStore.getState();
    useStore.getState().markKnown("vocab", "v1");
    const s = useStore.getState();
    const st = s.learningStates["vocab:v1"];
    expect(st.box).toBe(5);
    expect(st.nextDue - Date.now()).toBeGreaterThan((KNOWN_INTERVAL_DAYS - 1) * DAY);
    expect(s.heatmap[toLocalDateKey(Date.now())]).toBe(1);
    expect(s.currentStreak).toBe(1);
    expect(s.quizStats).toEqual({});
    expect(s.ratings).toEqual({});
    expect(s.progression?.xp).toBe(before.progression?.xp);
    expect(loadReviewLog()).toHaveLength(0);
  });

  it("keeps the card out of today's review deck", () => {
    useStore.getState().markKnown("vocab", "v1");
    const deck = buildReviewDeck(useStore.getState().learningStates, Date.now() + 30 * DAY, () => true);
    expect(deck).toHaveLength(0);
  });
});

describe("StudyCard — 이미 잘 알아요", () => {
  it("marks known, advances like 알고있음, and is undone by the undo button", () => {
    const onJudged = vi.fn();
    const onPrev = vi.fn();
    render(
      <StudyCard
        body={<div>x</div>}
        position={1}
        total={2}
        onPrev={onPrev}
        onNext={vi.fn()}
        onJudged={onJudged}
        grade={{ mode: "kanji", cardId: "語" }}
      />,
    );
    const btn = screen.getByRole("button", { name: /이미 잘 알아요/ });
    expect(btn.className).toContain("min-h-[44px]");
    fireEvent.click(btn);
    expect(useStore.getState().learningStates["kanji:語"]?.box).toBe(5);
    expect(onJudged).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByLabelText("직전 판정 되돌리기"));
    expect(useStore.getState().learningStates["kanji:語"]).toBeUndefined();
    expect(useStore.getState().heatmap).toEqual({});
    expect(onPrev).toHaveBeenCalledTimes(1);
  });

  it("is not offered on ungraded (prev/next) study cards", () => {
    render(<StudyCard body={null} position={1} total={1} onPrev={vi.fn()} onNext={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /이미 잘 알아요/ })).toBeNull();
  });
});
