import { describe, expect, it } from "vitest";
import { buildPatternIndex, lookupPattern } from "@/lib/grammar-lookup";
import type { GrammarCard } from "@/lib/types";

const card = (id: string, pattern: string, meaningKo: string): GrammarCard => ({
  id, type: "pattern", pattern, meaningKo, koreanStructure: "", examples: [], quizzes: [], jlptLevel: 5,
});

describe("grammar pattern lookup", () => {
  const index = buildPatternIndex([
    card("a", "〜てもいい", "~해도 된다"),
    card("b", "〜ば／〜たら", "~하면"),
    { id: "p", type: "particle_contrast", particles: ["は", "が"], rule: "", examples: [], quizzes: [], jlptLevel: 5 },
  ]);

  it("matches a choice with or without the leading 〜 and highlight markup", () => {
    expect(lookupPattern(index, "てもいい")?.id).toBe("a");
    expect(lookupPattern(index, "[[〜てもいい]]")?.id).toBe("a");
  });

  it("indexes each alternative of a multi-form pattern", () => {
    expect(lookupPattern(index, "たら")?.id).toBe("b");
    expect(lookupPattern(index, "ば")?.id).toBe("b");
  });

  it("ignores particle contrast cards and unknown choices", () => {
    expect(lookupPattern(index, "は")).toBeUndefined();
    expect(lookupPattern(index, "食べましょう")).toBeUndefined();
  });

  it("finds the pattern at the end of a conjugated choice", () => {
    const idx = buildPatternIndex([
      card("te", "〜てはいけない", "금지"),
      card("exp", "〜たことがある", "경험"),
      card("can", "〜ことができる", "가능"),
      card("want", "〜たい", "희망"),
      card("shimau", "〜てしまう", "완료"),
      card("quote", "〜って", "인용"),
    ]);
    expect(lookupPattern(idx, "撮ってはいけない")?.id).toBe("te");
    expect(lookupPattern(idx, "飲んではいけません")?.id).toBe("te");
    expect(lookupPattern(idx, "行ったことがあります")?.id).toBe("exp");
    expect(lookupPattern(idx, "会うことができません")?.id).toBe("can");
    expect(lookupPattern(idx, "行きたいです")?.id).toBe("want");
    expect(lookupPattern(idx, "会いたくありません")?.id).toBe("want");
    expect(lookupPattern(idx, "暖めてしまって")?.id).toBe("shimau");
    // 한 글자 가나 앞부분은 다른 말
    expect(lookupPattern(idx, "みたい")).toBeUndefined();
  });
});
