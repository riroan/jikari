import { describe, expect, it } from "vitest";
import { blankSurfaces, meaningHasKeyword, vocabIdsFor } from "@/lib/chapter-match";
import type { VocabCard } from "@/lib/types";

describe("단원 키워드는 낱말로 맞춘다", () => {
  it.each([
    ["강", "강", true],
    ["건강", "강", false],
    ["역시", "역", false],
    ["일어나다", "일", false],
    ["힘들다", "들다", false],
    ["손에 들다", "들다", true],
    ["비상 전화", "전화", true],
    ["국제전화", "전화", true],
    ["공부하다", "공부", true],
  ])("뜻 %s · %s → %s", (m, k, ok) => expect(meaningHasKeyword(m, k)).toBe(ok));
  it("빈칸은 단원 단어의 원형·활용형이어야 한다", () => {
    const s = blankSurfaces([
      { id: "行く", word: "行く", reading: "いく", meanings: [], koreanMeanings: ["가다"], jlptLevel: 5, verbGroup: "godan", adjGroup: "not_adj" } as VocabCard,
    ]);
    expect(s.has("行く")).toBe(true);
    expect(s.has("行って")).toBe(true);
    expect(s.has("来て")).toBe(false);
  });
  it("id가 단어와 다른 카드도 단어로 찾는다", () => {
    const m = new Map([["クラス", { id: "クラス", word: "クラス" }], ["グラス(食器)", { id: "グラス(食器)", word: "グラス" }]]);
    expect(vocabIdsFor("クラス", m)).toEqual(["クラス"]);
    expect(vocabIdsFor("グラス", m)).toEqual(["グラス(食器)"]);
    expect(vocabIdsFor("없는 말", m)).toEqual([]);
  });
});
