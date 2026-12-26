import { describe, expect, it } from "vitest";
import { buildExampleIndex, findExamples, findExtraExample } from "@/lib/examples";
import type { ExpressionCard, SentenceCard } from "@/lib/types";

const s = (sentence: string, blank: string, sentenceRuby?: string): SentenceCard =>
  ({ id: sentence, category: "vocab", sentence, sentenceRuby, blank, distractors: [], translation: "번역", jlptLevel: 5 }) as SentenceCard;
const idx = buildExampleIndex(
  [
    s("毎日、水を＿＿＿。", "飲む", "{毎日|まいにち}、{水|みず}を＿＿＿。"),
    s("日本に行きます。", "x"),
    s("銀行はあそこです。", "x"),
    s("ご飯を食べました。", "x"),
    s("本を読む。", "x"),
    s("はいる。", "x"),
    s("＿＿＿にありますよ。", "そこ"),
    s("毎日＿＿＿を炊きます。", "米"),
  ],
  [{ id: "e", expression_jp: "お疲れ様でした", ruby: "{お疲|つか}れ{様|さま}でした", translation_ko: "수고", situation_ko: "", register: "polite" } as ExpressionCard],
);
const w = (word: string, g?: object) => findExamples({ word, ...g }, idx, 5).map((e) => e.plain);

describe("findExamples", () => {
  it("fills the blank and keeps ruby", () => {
    expect(findExamples({ word: "水" }, idx)[0].ruby).toBe("{毎日|まいにち}、{水|みず}を飲む。");
  });
  it("matches verb stems", () => {
    expect(w("食べる", { verbGroup: "ichidan" })).toEqual(["ご飯を食べました。"]);
    expect(w("飲む", { verbGroup: "godan" })).toHaveLength(1);
  });
  it("skips a sentence where the furigana says it is a different word", () => {
    const idx = buildExampleIndex([], [
      { id: "a", expression_jp: "", ruby: "{病院|びょういん}に{行|い}った", translation_ko: "", situation_ko: "", register: "polite" },
      { id: "b", expression_jp: "", ruby: "{会議|かいぎ}を{行|おこな}った", translation_ko: "", situation_ko: "", register: "polite" },
      { id: "c", expression_jp: "", ruby: "もう{品切|しなぎ}れです", translation_ko: "", situation_ko: "", register: "polite" },
    ]);
    const plainOf = (word: string, reading: string, verbGroup?: "godan") =>
      findExamples({ word, reading, verbGroup }, idx).map((e) => e.plain);
    expect(plainOf("行う", "おこなう", "godan")).toEqual(["会議を行った"]);
    expect(plainOf("行く", "いく", "godan")).toEqual(["病院に行った"]);
    expect(plainOf("品切", "しなぎれ")).toEqual(["もう品切れです"]);
  });
  it("우연히 이어진 글자·짝이 되는 다른 동사는 예문이 아니다", () => {
    const pick = (lines: string[], word: string, g?: object) =>
      findExamples({ word, ...g }, buildExampleIndex(lines.map((l) => s(l, "x")), [])).map((e) => e.plain);
    const godan = { verbGroup: "godan" };
    expect(pick(["{天気|てんき}がいいから{洗濯|せんたく}をしよう"], "気がする", { verbGroup: "irregular" })).toEqual([]);
    expect(pick(["{出席|しゅっせき}を{取|と}る"], "席を取る", godan)).toEqual([]);
    expect(pick(["{毎日|まいにち}{本|ほん}を読む"], "日本")).toEqual([]);
    expect(pick(["二十四時間あいている"], "四時")).toEqual([]);
    expect(pick(["家に戻った"], "戻す", godan)).toEqual([]);
    expect(pick(["雪が積もっている"], "積む", godan)).toEqual([]);
    expect(pick(["映画は楽しい"], "楽しむ", godan)).toEqual([]);
    expect(pick(["本を戻しておく", "お酒を減らす"], "戻す", godan)).toEqual(["本を戻しておく"]);
  });
  it("합성어 속 예문은 확실한 예문이 없을 때만", () => {
    const at = (lines: string[]) => findExamples({ word: "契約" }, buildExampleIndex(lines.map((l) => s(l, "x")), [])).map((e) => e.plain);
    expect(at(["契約書を読む"])).toEqual(["契約書を読む"]);
    expect(at(["契約書を読む", "来年まで契約がある"])).toEqual(["来年まで契約がある"]);
  });
  it("묻는 문장 → 쉬운 문장 → 짧은 문장 순", () => {
    const lv = (line: string, blank: string, jlptLevel: number) => ({ ...s(line, blank), jlptLevel }) as SentenceCard;
    const cards = [lv("難しい文で水を使う", "x", 1), lv("水を飲んでいる", "x", 5), lv("水を飲む", "x", 5), lv("＿＿＿が冷たいと言われた", "水", 2)];
    expect(findExamples({ word: "水" }, buildExampleIndex(cards, []), 3).map((e) => e.plain)).toEqual(["水が冷たいと言われた", "水を飲む", "水を飲んでいる"]);
  });
  it("1-char stem needs kana after and no kanji before (no 銀行)", () => {
    expect(w("行く", { verbGroup: "godan" })).toEqual(["日本に行きます。"]);
  });
  it("1-char kanji word is not matched inside compounds", () => {
    expect(w("本")).toEqual(["本を読む。"]);
  });
  it("short kana words are skipped", () => {
    expect(w("いる", { verbGroup: "ichidan" })).toEqual([]);
  });
  it("a sentence whose blank is the word is its example, even short kana or inside kanji", () => {
    expect(w("そこ")).toEqual(["そこにありますよ。"]);
    expect(w("米")).toEqual(["毎日米を炊きます。"]);
  });
  it("kana-only godan verbs match their ます form (いたします, おります)", () => {
    const ix = buildExampleIndex([s("ご案内いたします。", "x"), s("父は家におります。", "x")], []);
    expect(findExamples({ word: "いたす", verbGroup: "godan" }, ix).map((e) => e.plain)).toEqual(["ご案内いたします。"]);
    expect(findExamples({ word: "おる", verbGroup: "godan" }, ix).map((e) => e.plain)).toEqual(["父は家におります。"]);
  });
  it("no match -> empty; searches expressions; caps at 2", () => {
    expect(w("猫")).toEqual([]);
    expect(w("お疲れ様")).toEqual(["お疲れ様でした"]);
    expect(findExamples({ word: "を" }, idx)).toEqual([]);
    expect(findExamples({ word: "日本" }, idx, 2).length).toBeLessThanOrEqual(2);
    expect(findExamples({ word: "行きます" }, idx, 1)).toHaveLength(1);
  });
});

describe("godan te/ta forms", () => {
  const ix = buildExampleIndex(
    [
      s("水を飲んだ。", "x"), s("手紙を書いて送る。", "x"), s("学校に行った。", "x"),
      s("泳いでいる。", "x"), s("話して笑う。", "x"), s("待って。", "x"),
      s("遊んで帰る。", "x"), s("手を洗った。", "x"), s("銀行った。", "x"), s("あった。", "x"),
    ],
    [],
  );
  const m = (word: string) => findExamples({ word, verbGroup: "godan" }, ix, 5).map((e) => e.plain);
  it("matches sound-change forms", () => {
    expect(m("飲む")).toEqual(["水を飲んだ。"]);
    expect(m("書く")).toEqual(["手紙を書いて送る。"]);
    expect(m("行く")).toEqual(["学校に行った。"]);
    expect(m("泳ぐ")).toEqual(["泳いでいる。"]);
    expect(m("話す")).toEqual(["話して笑う。"]);
    expect(m("待つ")).toEqual(["待って。"]);
    expect(m("遊ぶ")).toEqual(["遊んで帰る。"]);
  });
  it("does not use the wrong ending or match kana-only words", () => {
    expect(m("洗う")).toEqual(["手を洗った。"]);
    expect(m("飲む")).not.toContain("水を飲いた。");
    expect(m("ある")).toEqual([]);
  });
  it("가나 말이 더 긴 말 속에 우연히 들어 있으면 확실한 예문을 먼저 쓴다", () => {
    const kx = buildExampleIndex([
      { sentence: "宿題のプリントを配った。", translation: "", blank: "x" } as never,
      { sentence: "水をください。", translation: "", blank: "x" } as never,
      { sentence: "甘いプリンを食べた。", translation: "", blank: "x" } as never,
      { sentence: "この服はださい。", translation: "", blank: "x" } as never,
    ], []);
    expect(findExamples({ word: "プリン" }, kx).map((e) => e.plain)).toEqual(["甘いプリンを食べた。"]);
    expect(findExamples({ word: "ださい", adjGroup: "i_adj" }, kx).map((e) => e.plain)).toEqual(["この服はださい。"]);
  });
  it("finds conjugated kana-only verbs of 3+ chars", () => {
    const kx = buildExampleIndex([
      { sentence: "財布をなくしてしまった。", translation: "", blank: "x" } as never,
      { sentence: "電気をつけてください。", translation: "", blank: "x" } as never,
      { sentence: "とてもうれしかった。", translation: "", blank: "x" } as never,
    ], []);
    expect(findExamples({ word: "しかる", verbGroup: "godan" }, kx)).toEqual([]);
    expect(findExamples({ word: "なくす", verbGroup: "godan" }, kx).map((e) => e.plain)).toEqual(["財布をなくしてしまった。"]);
    expect(findExamples({ word: "つける", verbGroup: "ichidan" }, kx).map((e) => e.plain)).toEqual(["電気をつけてください。"]);
  });
});

describe("findExtraExample", () => {
  const grammar = [
    { id: "g", type: "pattern", pattern: "〜一方だ", examples: [{ jp: "{物価|ぶっか}は{上|あ}がる[[{一方|いっぽう}だ]]", ko: "" }] },
  ] as never;
  const passages = [{ lines: [["それにしても{暑|あつ}い", ""]] }];
  const f = (word: string, reading: string) => findExtraExample({ word, reading }, grammar, passages).map((e) => e.plain);
  it("문법 예문·짧은 글에서 찾되, 단어가 곧 문형이거나 가나뿐이면 뺀다", () => {
    expect(f("物価", "ぶっか")).toEqual(["物価は上がる一方だ"]);
    expect(f("一方", "いっぽう")).toEqual([]);
    expect(f("それに", "それに")).toEqual([]);
  });
});
