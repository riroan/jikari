import { describe, expect, test } from "vitest";
import {
  bundleFor, fillBundles, freshAllowance, freshWords, leftCounts, parsePlan, pickPassage, pickPattern, todayLeft,
  type BundleSource, type TodayPlan,
} from "@/lib/today";
import type { CardMode, LearningState } from "@/lib/types";

const NOW = 1_800_000_000_000;
const DAY = 86_400_000;
const st = (mode: CardMode, cardId: string, o: Partial<LearningState> = {}): LearningState => ({
  cardKey: `${mode}:${cardId}`, mode, cardId, box: 1, nextDue: NOW + DAY, correctStreak: 0, lastReviewed: NOW - DAY, ...o,
});
const states = (...xs: LearningState[]) => Object.fromEntries(xs.map((x) => [x.cardKey, x]));

describe("freshAllowance", () => {
  const f = (due: number, ahead = 0, goal = 20, accuracy: number | null = null) =>
    freshAllowance({ due, ahead, goal, accuracy });
  test("여유의 1/3, 최대 10장", () => {
    expect(f(0).count).toBe(6);
    expect(f(11).count).toBe(3);
    expect(f(0, 0, 100).count).toBe(10);
  });
  test("오늘 비었어도 이번 주가 차 있으면 줄인다", () => {
    expect(f(0, 14).count).toBe(2);
    expect(f(0, 25)).toEqual({ count: 0, note: "이번 주 복습이 많아 오늘은 새 카드를 쉬어요" });
  });
  test("복습이 목표를 넘으면 0장이고 이유를 말한다", () => {
    expect(f(20)).toEqual({ count: 0, note: "복습이 하루 목표만큼 차서 오늘은 새 카드를 쉬어요" });
    expect(f(200).count).toBe(0);
  });
  test("정답률이 낮으면 절반", () => {
    expect(f(0, 0, 20, 60)).toEqual({ count: 3, note: "최근 정답률이 60%라 새 카드는 3장만 넣었어요" });
    expect(f(0, 0, 20, 70).count).toBe(6);
  });
});

describe("pickPassage", () => {
  const ps = [{ id: "a", level: 5 }, { id: "b", level: 5 }, { id: "c", level: 4 }, { id: "d", level: 3 }];
  const words: Record<string, { id: string }[]> = { a: [{ id: "x" }, { id: "y" }], b: [{ id: "x" }], c: [], d: [] };
  const pick = (read: Record<string, number>, rating: number) => pickPassage(ps, read, rating, (id) => words[id], {});
  test("실력에 맞는 레벨에서 모르는 단어가 적은 글", () => {
    expect(pick({}, 1000)).toBe("b");
    expect(pick({}, 1250)).toBe("c");
    expect(pick({}, 2000)).toBe("d"); // 글은 N3까지
  });
  test("그 레벨을 다 읽었으면 가까운 레벨, 전부 읽었으면 null", () => {
    expect(pick({ a: 1, b: 0 }, 1000)).toBe("c");
    expect(pick({ a: 1, b: 1, c: 1, d: 1 }, 1000)).toBeNull();
  });
});

describe("새 카드 묶음", () => {
  const src: BundleSource = {
    sentencesOf: (w) => ({ 駅員: ["s1", "s2"], 駅前: ["s3"] })[w] ?? [],
    kanjiOf: (c) => (["駅", "員", "前"].includes(c) ? c : undefined),
  };
  const w1 = { id: "w1", word: "駅員" };
  const w2 = { id: "w2", word: "駅前" };

  test("글에 나오는 단어 먼저, 그다음 실력에 가까운 순. 본 단어와 너무 어려운 글 단어는 앞세우지 않는다", () => {
    const words = [
      { id: "far", word: "", difficulty: 2000 },
      { id: "near", word: "", difficulty: 1000 },
      { id: "inText", word: "", difficulty: 1250 },
      { id: "hardInText", word: "", difficulty: 1750 },
      { id: "seen", word: "", difficulty: 1000 },
    ];
    const out = freshWords(words, states(st("vocab", "seen")), 1000, new Set(["inText", "hardInText"]));
    expect(out.map((w) => w.id)).toEqual(["inText", "near", "hardInText", "far"]);
  });
  test("자리가 모자라면 단어 → 문장 → 한자 순으로 채운다", () => {
    expect(bundleFor(w1, {}, src, 1)).toEqual({ word: "w1" });
    expect(bundleFor(w1, {}, src, 2)).toEqual({ word: "w1", sentence: "s1" });
    expect(bundleFor(w1, {}, src, 3)).toEqual({ word: "w1", sentence: "s1", kanji: "駅" });
  });
  test("이미 본 문장·한자는 건너뛴다", () => {
    const s = states(st("sentence", "s1"), st("kanji", "駅"));
    expect(bundleFor(w1, s, src)).toEqual({ word: "w1", sentence: "s2", kanji: "員" });
  });
  test("정해진 장수를 넘지 않고 같은 한자를 두 번 넣지 않는다", () => {
    expect(fillBundles([w1, w2], 6, {}, src)).toEqual([
      { word: "w1", sentence: "s1", kanji: "駅" },
      { word: "w2", sentence: "s3", kanji: "前" },
    ]);
    expect(fillBundles([w1, w2], 4, {}, src)).toEqual([
      { word: "w1", sentence: "s1", kanji: "駅" },
      { word: "w2" },
    ]);
    expect(fillBundles([w1], 0, {}, src)).toEqual([]);
  });
});

describe("오늘의 문형", () => {
  const pats = [
    { id: "n3", difficulty: 1500 },
    { id: "n5", difficulty: 1000 },
    { id: "글n4", difficulty: 1250 },
    { id: "글n2", difficulty: 1750 },
  ];
  const inText = new Set(["글n4", "글n2"]);
  test("읽을 글에 쓰인 것 먼저, 너무 어려우면 실력에 가까운 것", () => {
    expect(pickPattern(pats, {}, 1000, inText, 5)).toBe("글n4");
    expect(pickPattern(pats, states(st("grammar", "pattern:글n4")), 1000, inText, 5)).toBe("n5");
    expect(pickPattern(pats, {}, 1500, new Set(), 5)).toBe("n3");
  });
  test("새 카드가 적은 날과 다 배운 뒤에는 넣지 않는다", () => {
    expect(pickPattern(pats, {}, 1000, inText, 2)).toBeNull();
    expect(pickPattern([], {}, 1000, inText, 5)).toBeNull();
  });
  test("읽고 나면 문제만 남고, 답하면 끝난다. 둘을 합쳐 한 장으로 센다", () => {
    const p: TodayPlan = { day: "d", at: NOW, note: "", skipped: [], passage: null, review: [], fresh: [], pattern: "x" };
    const a = todayLeft(p, {}, {}, NOW);
    expect(a.study).toEqual([{ mode: "grammar", id: "x" }]);
    expect(leftCounts(a).fresh).toBe(1);
    const b = todayLeft({ ...p, patternRead: true }, {}, {}, NOW);
    expect(b.study).toEqual([]);
    expect(b.pattern).toBe("x");
    expect(leftCounts(b).fresh).toBe(1);
    expect(leftCounts(todayLeft({ ...p, patternRead: true }, states(st("grammar", "pattern:x")), {}, NOW)).fresh).toBe(0);
  });
});

describe("todayLeft", () => {
  const plan: TodayPlan = {
    day: "2027-01-15", at: NOW, note: "", skipped: [], passage: "p1",
    review: [
      { mode: "vocab", cardId: "r1", key: "vocab:r1" },
      { mode: "particle", cardId: "r2", key: "sentence:r2" },
    ],
    fresh: [{ word: "w1", sentence: "s1", kanji: "駅" }, { word: "w2", sentence: "s2" }],
  };
  test("처음엔 전부 남아 있다", () => {
    const l = todayLeft(plan, states(st("vocab", "r1"), st("sentence", "r2")), {}, NOW);
    expect(leftCounts(l)).toEqual({ review: 2, fresh: 5, read: 1 });
    expect(l.study.map((x) => x.id)).toEqual(["w1", "駅", "w2"]);
  });
  test("계획 뒤에 답한 카드(맞든 틀리든)와 읽은 글은 끝난 것", () => {
    const s = states(st("vocab", "r1", { lastReviewed: NOW + 5 }), st("vocab", "w1", { lastReviewed: NOW + 6 }));
    const l = todayLeft(plan, s, { p1: 0 }, NOW + 10);
    expect(leftCounts(l)).toEqual({ review: 1, fresh: 4, read: 0 });
  });
  test("「이미 잘 알아요」로 치운 단어는 문장으로 다시 묻지 않는다", () => {
    const s = states(st("vocab", "w1", { box: 5, nextDue: NOW + 180 * DAY, lastReviewed: NOW + 1 }));
    expect(todayLeft(plan, s, {}, NOW + 2).recall).toEqual(["s2"]);
  });
  test("건너뛴 단계는 비어 있다", () => {
    const l = todayLeft({ ...plan, skipped: ["review", "fresh"] }, {}, {}, NOW);
    expect(leftCounts(l)).toEqual({ review: 0, fresh: 0, read: 1 });
  });
  test("저장된 계획은 그날만 쓰고, 깨졌으면 버린다", () => {
    const raw = JSON.stringify(plan);
    expect(parsePlan(raw, "2027-01-15")).toEqual(plan);
    expect(parsePlan(raw, "2027-01-16")).toBeNull();
    expect(parsePlan("{", "2027-01-15")).toBeNull();
    expect(parsePlan(null, "2027-01-15")).toBeNull();
  });
});
