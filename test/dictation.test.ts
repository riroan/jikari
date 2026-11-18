import { describe, expect, it } from "vitest";
import { checkDictation, dictationReading } from "@/lib/dictation";

describe("dictationReading", () => {
  it("builds kana from furigana markup and drops punctuation/spaces", () => {
    expect(dictationReading("{お疲|つか}れ{様|さま}でした。")).toBe("おつかれさまでした");
    expect(dictationReading("ありがとう、ございます！")).toBe("ありがとうございます");
  });
  it("keeps ー (no vowel expansion) for display", () => {
    expect(dictationReading("{珈琲|コーヒー}")).toBe("こーひー");
    expect(dictationReading("コーヒー")).toBe("こーひー");
  });
  it("returns null when kanji has no reading", () => {
    expect(dictationReading("お疲れ様")).toBeNull();
  });
});

describe("checkDictation", () => {
  const r = "いってきます";
  it("ignores punctuation and spaces", () => {
    expect(checkDictation("いって、きます。 ", r).correct).toBe(true);
    expect(checkDictation("いってきます", "いって、きます！").correct).toBe(true);
  });
  it("accepts katakana for hiragana", () => {
    expect(checkDictation("イッテキマス", r).correct).toBe(true);
  });
  it("distinguishes small tsu", () => {
    expect(checkDictation("いてきます", r).correct).toBe(false);
    expect(checkDictation("いつてきます", r).correct).toBe(false);
  });
  it("treats ー and written-out vowels alike", () => {
    expect(checkDictation("こーひー", "こーひー").correct).toBe(true);
    expect(checkDictation("コーヒー", "こーひー").correct).toBe(true);
    expect(checkDictation("こうひい", "こーひー").correct).toBe(true);
  });
  it("marks missed chars", () => {
    const { correct, diff } = checkDictation("いってます", r);
    expect(correct).toBe(false);
    expect(diff.filter((d) => !d.ok).map((d) => d.ch)).toEqual(["き"]);
  });
  it("diff aligns 1:1 with the original reading chars", () => {
    const { diff } = checkDictation("こうひ", "こーひー");
    expect(diff).toHaveLength([..."こーひー"].length);
    expect(diff.map((d) => d.ok)).toEqual([true, true, true, false]);
  });
  it("empty input is wrong", () => {
    expect(checkDictation("、。", r).correct).toBe(false);
  });
});

describe("checkDictation — 한자 표기 인정", () => {
  const markup = "{今日|きょう}は{雨|あめ}です。";
  const r = "きょうはあめです";
  it("한자·가나·섞어 쓴 표기 모두 정답", () => {
    expect(checkDictation("今日は雨です", r, markup).correct).toBe(true);
    expect(checkDictation("きょうは雨です。", r, markup).correct).toBe(true);
    expect(checkDictation("きょうはあめです", r, markup).correct).toBe(true);
  });
  it("markup이 없으면 가나만, 한자가 틀리면 오답", () => {
    expect(checkDictation("今日は雨です", r).correct).toBe(false);
    expect(checkDictation("今日は飴です", r, markup).correct).toBe(false);
  });
});
