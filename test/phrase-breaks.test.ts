import { describe, expect, it } from "vitest";
import { parseMarkup, stripMarkup } from "@/lib/jp-markup";
import { phraseBreaks, splitPhrases } from "@/lib/phrase-breaks";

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

describe("splitPhrases", () => {
  const phrases = (m: string) => splitPhrases(parseMarkup(m)).map(stripMarkup);
  it("groups ruby with its okurigana, particles and punctuation", () => {
    expect(phrases("{大|おお}きな{声|こえ}でお{願|ねが}いします。")).toEqual(["大きな", "声で", "お願いします。"]);
    expect(phrases("「{今|いま}どこ？」と{聞|き}く。{私|わたし}も")).toEqual(["「今どこ？」と", "聞く。", "私も"]);
  });
  it("keeps spaces outside the phrases and short highlights whole", () => {
    expect(phrases("{漢字|かんじ} 읽기")).toEqual(["漢字", " ", "읽기"]);
    expect(phrases("{寝|ね}[[なさい]]、{早|はや}く")).toEqual(["寝なさい、", "早く"]);
  });
  it("finds the heads of kana-only phrases", () => {
    expect(phrases("ご{親切|しんせつ}にありがとうございます。")).toEqual(["ご親切に", "ありがとう", "ございます。"]);
    expect(phrases("{教|おし}えてください")).toEqual(["教えて", "ください"]);
  });
  it("breaks after まで only when a new word follows", () => {
    expect(phrases("{最後|さいご}まであきらめない")).toEqual(["最後まで", "あきらめない"]);
    expect(phrases("お{疲|つか}れさまです")).toEqual(["お疲れさまです"]);
    expect(phrases("{駅|えき}までは")).toEqual(["駅までは"]);
  });
  it("breaks before common kana words after a particle", () => {
    expect(phrases("どちらからいらっしゃいましたか")).toEqual(["どちらから", "いらっしゃいましたか"]);
    expect(phrases("{来月|らいげつ}{結婚|けっこん}することになりました")).toEqual(["来月結婚することに", "なりました"]);
    expect(phrases("わかめなどのスープ")).toEqual(["わかめなどの", "スープ"]);
  });
  it("breaks before an opening paren, not after it", () => {
    expect(phrases("ように{見|み}える(雲が見える)")).toEqual(["ように", "見える", "(雲が", "見える)"]);
  });
  it("loses nothing", () => {
    const m = "この[[{前|まえ}の{日|ひ}に{行|い}ったことがある]]{店|みせ}";
    expect(phrases(m).join("")).toBe(stripMarkup(parseMarkup(m)));
  });
});
