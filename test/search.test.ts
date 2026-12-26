import { describe, expect, it } from "vitest";
import { buildIndex, dissect, search, type SearchSource } from "@/lib/search";

const src: SearchSource = {
  kanji: [
    {
      id: "k1", kanji: "食", onReadings: ["ショク"], kunReadings: ["た.べる"],
      meanings: ["eat"], jlptLevel: 5, koreanHanja: "食", koreanSound: ["식"], koreanMeaning: "먹을",
    },
  ],
  vocab: [
    { id: "v1", word: "食べる", reading: "たべる", meanings: ["to eat"], koreanMeanings: ["먹다"], ruby: "{食|た}べる", jlptLevel: 5 },
    { id: "v2", word: "食べ物", reading: "たべもの", meanings: ["food"], koreanMeanings: ["음식"], jlptLevel: 5 },
    { id: "v3", word: "お食事", reading: "おしょくじ", meanings: ["meal"], koreanMeanings: ["식사"], jlptLevel: 5 },
  ],
  sentences: [
    { id: "s1", category: "vocab", sentence: "パンを＿＿＿。", sentenceRuby: "パンを＿＿＿。", blank: "食べる", blankRuby: "{食|た}べる", distractors: [], translation: "빵을 먹는다.", jlptLevel: 5 },
  ],
  expressions: [
    { id: "e1", situation_ko: "식사 전에", expression_jp: "いただきます", register: "polite", translation_ko: "잘 먹겠습니다" },
  ],
  grammar: [
    {
      id: "g1", type: "pattern", pattern: "〜たい", koreanStructure: "〜하고 싶다", meaningKo: "하고 싶다",
      examples: [{ jp: "{食|た}べたい", ko: "먹고 싶다" }], quizzes: [], jlptLevel: 5,
    },
  ],
};
const idx = buildIndex(src);
const keys = (q: string) => search(idx, q).hits.map((h) => h.key);

describe("search", () => {
  it("empty query returns nothing", () => {
    expect(search(idx, "  ")).toEqual({ hits: [], total: 0 });
  });
  it("romaji matches kana reading, exact before prefix before contains", () => {
    const k = keys("tabemono");
    expect(k[0]).toBe("vocab:v2");
    const r = keys("taberu");
    expect(r.slice(0, 2)).toContain("vocab:v1"); // kanji kun reading ties as exact
  });
  it("katakana query matches hiragana reading", () => {
    expect(keys("タベル")).toContain("vocab:v1");
  });
  it("kanji query ranks exact kanji first, then prefix, then contains", () => {
    const k = keys("食");
    expect(k[0]).toBe("kanji:k1");
    expect(k.indexOf("vocab:v1")).toBeLessThan(k.indexOf("vocab:v3"));
  });
  it("Korean query matches meanings across subjects", () => {
    const k = keys("먹");
    expect(k).toEqual(expect.arrayContaining(["vocab:v1", "sentence:s1", "expression:e1", "kanji:k1"]));
  });
  it("한글 검색은 뜻이 같은 카드가 음만 같은 한자보다 먼저다", () => {
    const k = (id: string, kanji: string, koreanMeaning: string) => ({
      ...src.kanji[0], id, kanji, koreanHanja: kanji, koreanSound: ["약"], koreanMeaning,
    });
    const i = buildIndex({
      ...src,
      kanji: [k("a", "弱", "약할"), k("b", "薬", "약")],
      vocab: [{ ...src.vocab[0], id: "c", word: "薬", reading: "くすり", koreanMeanings: ["약"], ruby: undefined }],
    });
    expect(search(i, "약").hits.map((h) => h.key)).toEqual(["kanji:b", "vocab:c", "kanji:a"]);
  });
  it("finds sentences by reading and strips pattern tilde", () => {
    expect(keys("ぱんをたべる")).toContain("sentence:s1");
    expect(keys("たい")).toContain("grammar:g1");
  });
  it("소리가 같아도 적은 그대로인 단어가 먼저다", () => {
    const i = buildIndex({
      ...src,
      vocab: [
        { id: "暮らす", word: "暮らす", reading: "くらす", meanings: ["live"], koreanMeanings: ["살다"], ruby: "{暮|く}らす", jlptLevel: 3 },
        { id: "クラス", word: "クラス", reading: "クラス", meanings: ["class"], koreanMeanings: ["반"], jlptLevel: 5 },
      ],
    });
    expect(search(i, "クラス").hits[0].speak).toBe("クラス");
  });
  it("caps hits but reports total", () => {
    const r = search(idx, "食", 2);
    expect(r.hits).toHaveLength(2);
    expect(r.total).toBeGreaterThan(2);
  });
});

describe("English prefix", () => {
  const i2 = buildIndex({
    ...src,
    vocab: [{ id: "v9", word: "水", reading: "みず", meanings: ["water"], koreanMeanings: ["물"], jlptLevel: 5 }],
  });
  it.each(["wat", "water"])("%s matches mid-word", (q) => {
    expect(search(i2, q).hits.map((h) => h.key)).toContain("vocab:v9");
  });
});

describe("부품으로 한자 찾기", () => {
  it("言으로 검색하면 言을 부품으로 쓰는 한자도 나온다", async () => {
    const { buildIndex, search } = await import("@/lib/search");
    const k = (id: string) => ({ id, kanji: id, onReadings: [], kunReadings: [], koreanMeaning: "", koreanSound: [], koreanHanja: id, meanings: [], jlptLevel: 5 });
    const idx = buildIndex({ kanji: [k("語"), k("話"), k("山")] as never, vocab: [], sentences: [], expressions: [], grammar: [] });
    const keys = search(idx, "言").hits.map((h) => h.key);
    expect(keys).toContain("kanji:語");
    expect(keys).toContain("kanji:話");
    expect(keys).not.toContain("kanji:山");
  });
});

describe("활용형으로 찾기", () => {
  const v = (id: string, word: string, reading: string, extra: object) =>
    ({ id, word, reading, meanings: [], koreanMeanings: [id], jlptLevel: 5, ...extra }) as never;
  const idx = buildIndex({
    kanji: [],
    vocab: [
      v("iku", "行く", "いく", { verbGroup: "godan" }),
      v("taberu", "食べる", "たべる", { verbGroup: "ichidan" }),
      v("takai", "高い", "たかい", { adjGroup: "i_adj" }),
    ],
    sentences: [],
    expressions: [],
    grammar: [],
  });
  const keys = (q: string) => search(idx, q).hits.map((h) => h.key);

  it("finds the dictionary word from a conjugated form, kanji or kana", () => {
    expect(keys("行った")).toEqual(["vocab:iku"]);
    expect(keys("たべて")).toEqual(["vocab:taberu"]);
    expect(keys("タカカッタ")).toEqual(["vocab:takai"]);
    expect(keys("食べなかった")).toEqual(["vocab:taberu"]);
    expect(keys("行きました")).toEqual(["vocab:iku"]);
    expect(keys("食べている")).toEqual(["vocab:taberu"]);
  });

  it("forms match only exactly — a bare ending doesn't pull in every verb", () => {
    expect(keys("ない")).toEqual([]);
    expect(keys("行っ")).toEqual([]);
  });
});

describe("dissect — 문장을 아는 말로 나누기", () => {
  const v = (word: string, reading: string, extra: object = {}) =>
    ({ id: word, word, reading, meanings: [], koreanMeanings: [word], jlptLevel: 5, ...extra }) as never;
  const g = (pattern: string, ...jp: string[]) =>
    ({ id: pattern, type: "pattern", jlptLevel: 2, pattern, koreanStructure: "", meaningKo: "", quizzes: [], examples: jp.map((x) => ({ jp: x, ko: "" })) }) as never;
  const k = (id: string) => ({ id, kanji: id, onReadings: [], kunReadings: [], koreanMeaning: "", koreanSound: [], koreanHanja: id, meanings: [], jlptLevel: 5 }) as never;
  const ix = buildIndex({
    kanji: [k("当"), k("店"), k("行")],
    vocab: [
      v("信じる", "しんじる", { verbGroup: "ichidan" }),
      v("帰る", "かえる", { verbGroup: "godan" }),
      v("済む", "すむ", { verbGroup: "godan" }),
      v("店", "みせ"),
      v("におい", "におい"),
      v("すごい", "すごい", { adjGroup: "i_adj" }),
      v("雨", "あめ"),
    ],
    sentences: [],
    expressions: [],
    grammar: [g("〜がたい", "{信|しん}じ[[がたい]]"), g("〜しか〜ない", "{水|みず}[[しか]]{飲|の}ま[[ない]]"), g("〜ので", "{雨|あめ}[[なので]]")],
  });
  const parts = (q: string) => dissect(ix, q).map((e) => e.key);

  it("활용된 단어와 문형을 문장 순서로 찾는다", () => {
    expect(parts("信じがたい")).toEqual(["vocab:信じる", "grammar:〜がたい"]);
    expect(parts("もう帰らなきゃ")).toEqual(["vocab:帰る"]);
    expect(parts("雨しか降らない")).toEqual(["vocab:雨", "grammar:〜しか〜ない"]);
  });
  it("가나로 적힌 카드도 한자 표기로 만난다", () => {
    expect(parts("この店は匂いが凄い")).toEqual(["vocab:店", "vocab:におい", "vocab:すごい"]);
    expect(search(ix, "匂い").hits.map((h) => h.key)).toEqual(["vocab:におい"]);
    expect(search(ix, "凄かった").hits.map((h) => h.key)).toEqual(["vocab:すごい"]);
  });
  it("단어에 안 든 한자는 한자 카드로, 한글·짧은 말은 나누지 않는다", () => {
    expect(parts("当店では")).toEqual(["kanji:当", "kanji:店"]);
    expect(parts("비가 온다")).toEqual([]);
    expect(parts("すみません、あの")).toEqual([]);
  });
});
