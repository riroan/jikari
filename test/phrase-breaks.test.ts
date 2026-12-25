import { describe, expect, it } from "vitest";
import { phraseBreaks } from "@/lib/phrase-breaks";

const split = (s: string) => {
  const at = phraseBreaks(s);
  return [...s].map((ch, i) => (at.has(i) ? `/${ch}` : ch)).join("");
};

describe("phraseBreaks", () => {
  it("breaks only where a phrase seems to start", () => {
    expect(split("週末は友達と山へ紅葉を見に行くつもりです。")).toBe("週末は/友達と/山へ/紅葉を/見に/行くつもりです。");
    expect(split("トイレに＿＿＿を置いた")).toBe("トイレに/＿＿＿を/置いた");
  });
  it("keeps お/ご with the word it belongs to", () => {
    expect(split("朝はご飯とお茶")).toBe("朝は/ご飯と/お茶");
    expect(split("お米を買う")).toBe("お米を/買う");
    expect(split("りんご三個")).toBe("りんご/三個");
  });
  it("keeps compounds and この/その together", () => {
    expect(split("食べ物を買う")).toBe("食べ物を/買う");
    expect(split("給料を一日で使い切った")).toBe("給料を/一日で/使い切った");
    expect(split("この前電車で乗り換えた")).toBe("この前電車で/乗り換えた");
    expect(split("高い枕で少し寝る")).toBe("高い/枕で/少し/寝る");
    expect(split("山を見に行く")).toBe("山を/見に/行く");
  });
  it("does not split long vowels or kanji compounds", () => {
    expect(split("らーめん屋")).toBe("らーめん/屋");
    expect(split("駅前広場")).toBe("駅前広場");
    expect(split("最初の一か月は無料")).toBe("最初の/一か月は/無料");
  });
});
