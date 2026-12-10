import { describe, expect, it } from "vitest";
import { buildPatternIndex, lookupPattern, plainEndings } from "@/lib/grammar-lookup";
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

  it("handles する stems, だ endings, godan ません and spaced alternatives", () => {
    const idx = buildPatternIndex([
      card("nagara", "〜ながら", "동시"),
      card("te", "〜てはいけない", "금지"),
      card("must", "〜なければならない", "의무"),
      card("plan", "〜つもり", "예정"),
      card("just", "〜たばかり", "막"),
      card("easy", "〜やすい / 〜にくい", "쉽다·어렵다"),
    ]);
    expect(lookupPattern(idx, "しながら")?.id).toBe("nagara");
    expect(lookupPattern(idx, "してはいけない")?.id).toBe("te");
    expect(lookupPattern(idx, "見なければなりません")?.id).toBe("must");
    expect(lookupPattern(idx, "つもりだ")?.id).toBe("plan");
    expect(lookupPattern(idx, "辞めたばかりだ")?.id).toBe("just");
    expect(lookupPattern(idx, "にくいです")?.id).toBe("easy");
  });

  it("tells appearance そう from hearsay そうだ by what precedes it", () => {
    const idx = buildPatternIndex([card("look", "〜そう(모양)", "~해 보인다"), card("hear", "〜そうだ (전문)", "~라고 한다")]);
    expect(lookupPattern(idx, "辛そうだ")?.id).toBe("look");
    expect(lookupPattern(idx, "降りそうです")?.id).toBe("look");
    expect(lookupPattern(idx, "降るそうだ")?.id).toBe("hear");
    expect(lookupPattern(idx, "高いそうです")?.id).toBe("hear");
  });

  it("finds a pattern from its bare core, without over-reaching", () => {
    const idx = buildPatternIndex([
      card("hazu", "〜はずだ", "당연"),
      card("tame", "〜ために", "목적"),
      card("naka", "なかなか〜ない", "좀처럼"),
      card("madeni", "〜までに", "기한"),
      card("soreni", "それに", "게다가"),
    ]);
    expect(lookupPattern(idx, "はず")?.id).toBe("hazu");
    expect(lookupPattern(idx, "ため")?.id).toBe("tame");
    expect(lookupPattern(idx, "なかなか")?.id).toBe("naka");
    // まで는 조사, それ는 지시어 — 〜までに·それに가 아니다
    expect(lookupPattern(idx, "まで")).toBeUndefined();
    expect(lookupPattern(idx, "それ")).toBeUndefined();
  });

  it("reads plain past and volitional endings, and keeps 〜たい apart from 〜みたい", () => {
    const idx = buildPatternIndex([
      card("miru", "〜てみる", "시도"),
      card("oku", "〜ておく", "준비"),
      card("shimau", "〜てしまう", "완료"),
      card("tai", "〜たい", "희망"),
      card("mitai", "〜みたい", "~같다"),
    ]);
    expect(lookupPattern(idx, "忘れてみた")?.id).toBe("miru");
    expect(lookupPattern(idx, "行っておこう")?.id).toBe("oku");
    expect(lookupPattern(idx, "行ってしまおう")?.id).toBe("shimau");
    expect(lookupPattern(idx, "住みたい")?.id).toBe("tai");
    expect(lookupPattern(idx, "飲みたくないです")?.id).toBe("tai");
    expect(lookupPattern(idx, "子供みたい")?.id).toBe("mitai");
    // おいた는 おい+た가 아니라 お+いた (〜ておく), 2단 て형 みて → みる
    expect(lookupPattern(idx, "忘れておいた")?.id).toBe("oku");
    expect(lookupPattern(idx, "飲んでみて")?.id).toBe("miru");
    const tame = buildPatternIndex([card("tame", "〜ために", "목적")]);
    expect(lookupPattern(tame, "のために")?.id).toBe("tame");
  });
});


describe("plainEndings — だった", () => {
  it("maps ようだった back to ようだ", () => {
    expect(plainEndings("ようだった")).toContain("ようだ");
  });
});

describe("relatedPatterns", () => {
  const p = (id: string, pattern: string, meaningKo: string) =>
    ({ id, type: "pattern", pattern, meaningKo, koreanStructure: "", examples: [], quizzes: [], jlptLevel: 4 }) as GrammarCard;
  it("links patterns the explanation quotes with 〜, not example words", async () => {
    const { relatedPatterns } = await import("@/lib/grammar-lookup");
    const all = [
      p("ty", "〜てよかった", "후회의 「〜ばよかった」와 반대. 「読んでいる」처럼"),
      p("by", "〜ばよかった", ""),
      p("ir", "〜ている", ""),
    ];
    expect(relatedPatterns(all, all[0] as never).map((c) => c.id)).toEqual(["by"]);
  });
});
