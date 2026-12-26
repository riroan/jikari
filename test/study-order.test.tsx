import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { loadStudyPos, resumeIndex, saveStudyPos, studyOrder } from "@/lib/study-order";
import { useResume } from "@/lib/use-study-deck";

const vocab = (rows: [string, number, number?][]) =>
  ({
    vocabById: new Map(rows.map(([id, jlptLevel, freq]) => [id, { id, jlptLevel, freq }])),
    vocabByWord: new Map(),
  }) as unknown as Parameters<typeof studyOrder>[2];

beforeEach(() => localStorage.clear());

describe("studyOrder", () => {
  it("쉬운 레벨부터, 자주 쓰이는 것부터, 같으면 id순 — 들어온 순서와 무관", () => {
    const cs = vocab([["d", 1, 60], ["b", 5, 40], ["a", 5, 40], ["c", 5, 55], ["e", 4, 70], ["f", 5]]);
    const want = ["c", "f", "a", "b", "e", "d"];
    expect(studyOrder("vocab", ["a", "b", "c", "d", "e", "f"], cs)).toEqual(want);
    expect(studyOrder("vocab", ["f", "e", "d", "c", "b", "a"], cs)).toEqual(want);
  });
});

describe("resumeIndex", () => {
  const order = ["a", "b", "c", "d"];
  it("마지막 카드로, 빠졌으면 그다음 카드로, 모르면 처음으로", () => {
    expect(resumeIndex(order, order, "c")).toBe(2);
    expect(resumeIndex(order, ["a", "b", "d"], "c")).toBe(2);
    expect(resumeIndex(order, ["a", "b"], "c")).toBe(0);
    expect(resumeIndex(order, order, undefined)).toBe(0);
    expect(resumeIndex(order, order, "없음")).toBe(0);
  });
});

describe("useResume", () => {
  const deck = ["a", "b", "c", "d"];
  const setup = (key: string | null) =>
    renderHook(({ k }) => {
      const [index, setIndex] = useState(0);
      useResume(k, deck, deck, index, setIndex);
      return { index, setIndex };
    }, { initialProps: { k: key } });

  it("다시 열면 이어지고, 덱마다 자리가 다르다", () => {
    const first = setup("vocab|all|5");
    act(() => first.result.current.setIndex(2));
    expect(loadStudyPos()).toEqual({ "vocab|all|5": "c" });
    first.unmount();
    const again = setup("vocab|all|5");
    expect(again.result.current.index).toBe(2);
    again.rerender({ k: "vocab|all|4" });
    expect(again.result.current.index).toBe(0);
    again.rerender({ k: "vocab|all|5" });
    expect(again.result.current.index).toBe(2);
  });

  it("key가 null이면 읽지도 쓰지도 않는다", () => {
    saveStudyPos("x", "d");
    const h = setup(null);
    act(() => h.result.current.setIndex(1));
    expect(h.result.current.index).toBe(1);
    expect(loadStudyPos()).toEqual({ x: "d" });
  });
});
