import { describe, expect, test } from "vitest";
import {
  initialRun,
  RUN_LENGTH,
  recordAnswer,
  retryId,
  retryMissed,
  summarize,
  type RunAnswer,
  type RunState,
} from "@/lib/quiz-run";

const a = (id: string, correct: boolean): RunAnswer => ({
  id,
  correct,
  front: id,
  back: `${id}!`,
});
const run = (s: RunState, ...xs: [string, boolean][]) =>
  xs.reduce((acc, [id, ok]) => recordAnswer(acc, a(id, ok), 4), s);

describe("quiz-run", () => {
  test("ends after the run length", () => {
    const s = run(initialRun, ["a", true], ["b", true], ["c", true]);
    expect(s.done).toBe(false);
    expect(run(s, ["d", false]).done).toBe(true);
  });

  test("summarize: accuracy, best streak, missed by last answer", () => {
    const sum = summarize([
      a("a", true),
      a("b", false),
      a("c", true),
      a("d", true),
      a("b", true),
    ]);
    expect(sum).toMatchObject({ total: 5, correct: 4, accuracy: 80, bestStreak: 3 });
    expect(sum.missed).toEqual([]);
    expect(summarize([a("x", false), a("y", false)]).missed.map((m) => m.id)).toEqual(["x", "y"]);
    expect(summarize([]).accuracy).toBe(0);
  });

  test("retry replays only missed cards and ends with the queue", () => {
    const done = run(initialRun, ["a", true], ["b", false], ["c", false], ["d", true]);
    const r = retryMissed(done);
    expect(r.retry).toEqual(["b", "c"]);
    expect(retryId(r)).toBe("b");
    const r2 = recordAnswer(r, a("b", true));
    expect(retryId(r2)).toBe("c");
    const r3 = recordAnswer(r2, a("c", false));
    expect(r3.done).toBe(true);
    expect(retryId(r3)).toBeNull();
    expect(summarize(r3.answers).missed.map((m) => m.id)).toEqual(["c"]);
  });

  test("retryMissed is a no-op when nothing was missed", () => {
    const done = run(initialRun, ["a", true], ["b", true], ["c", true], ["d", true]);
    expect(retryMissed(done)).toBe(done);
  });
});

describe("quiz-run short deck", () => {
  test("run ends at the deck length when shorter than RUN_LENGTH", () => {
    const s = [["a", true], ["b", true], ["c", true]].reduce(
      (acc, [id, ok]) => recordAnswer(acc, a(id as string, ok as boolean), Math.min(RUN_LENGTH, 3)),
      initialRun,
    );
    expect(s.done).toBe(true);
  });
});

describe("무한 판", () => {
  test("길이 Infinity면 끝나지 않고, finishRun으로 요약에 들어간다", async () => {
    const { finishRun } = await import("@/lib/quiz-run");
    let s = initialRun;
    for (let i = 0; i < 50; i++) s = recordAnswer(s, { id: `c${i}`, correct: i % 3 !== 0, front: "", back: "" }, Infinity);
    expect(s.done).toBe(false);
    s = finishRun(s);
    expect(s.done).toBe(true);
    expect(summarize(s.answers).total).toBe(50);
  });

  test("푼 문제가 없으면 finishRun은 그대로", async () => {
    const { finishRun } = await import("@/lib/quiz-run");
    expect(finishRun(initialRun)).toBe(initialRun);
  });
});

describe("판 안 재학습", () => {
  const rec = (s: RunState, id: string, ok: boolean, len = 5) => recordAnswer(s, a(id, ok), len, true);

  test("틀린 카드는 3문제 뒤에 다시 나오고, 그 답은 통계·길이에 들어가지 않는다", () => {
    let s = rec(initialRun, "a", false);
    expect(retryId(s, 5)).toBeNull();
    s = rec(rec(rec(s, "b", true), "c", true), "d", true);
    expect(retryId(s, 5)).toBe("a"); // 4번째 답 뒤 → a 차례
    s = rec(s, "a", true);
    expect(retryId(s, 5)).toBeNull();
    expect(s.done).toBe(false); // 새 문제는 아직 4개
    s = rec(s, "e", true);
    expect(s.done).toBe(true);
    const sum = summarize(s.answers);
    expect(sum.total).toBe(5);
    expect(sum.missed.map((m) => m.id)).toEqual(["a"]); // 처음 답 기준
  });

  test("판 끝에 남은 재학습은 앞당겨 묻고, 다시 묻는 건 한 번뿐", () => {
    let s = rec(initialRun, "a", true, 2);
    s = rec(s, "b", false, 2);
    expect(s.done).toBe(false);
    expect(retryId(s, 2)).toBe("b");
    s = rec(s, "b", false, 2);
    expect(s.done).toBe(true);
  });

  test("relearn을 끄면 예전처럼 길이에서 끝난다", () => {
    const s = recordAnswer(recordAnswer(initialRun, a("a", false), 2), a("b", true), 2);
    expect(s.done).toBe(true);
  });
});
