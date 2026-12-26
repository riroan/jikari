import { describe, expect, it } from "vitest";
import { wordsInText } from "@/lib/passage-words";
import type { VocabCard } from "@/lib/types";

const v = (word: string, reading: string, extra: Partial<VocabCard> = {}): VocabCard =>
  ({ id: word, word, reading, meanings: [], koreanMeanings: [word], jlptLevel: 5, verbGroup: "not_verb", adjGroup: "not_adj", ...extra }) as VocabCard;

describe("wordsInText", () => {
  const vocab = [
    v("日本", "にほん"),
    v("日本語", "にほんご"),
    v("帰る", "かえる", { verbGroup: "godan" }),
    v("一", "いち"),
    v("一日", "いちにち"),
    v("猫", "ねこ"),
    v("ここ", "ここ"),
  ];
  it("finds words in text order, conjugated verbs by their dictionary form", () => {
    expect(wordsInText("一日中日本語を話して、七時に帰りました。ここ", vocab).map((c) => c.word)).toEqual(["一日", "日本語", "帰る"]);
  });
  it("drops a word that only shows up inside a longer one", () => {
    expect(wordsInText("日本語", vocab).map((c) => c.word)).toEqual(["日本語"]);
    expect(wordsInText("日本と日本語", vocab).map((c) => c.word)).toEqual(["日本", "日本語"]);
  });
  it("이어진 글자가 우연히 다른 단어로 보이면 뺀다", () => {
    const vocab4 = [
      v("生む", "うむ", { verbGroup: "godan" }), v("生まれる", "うまれる", { verbGroup: "ichidan" }),
      v("元気", "げんき", { adjGroup: "na_adj" }), v("気になる", "きになる", { verbGroup: "godan" }),
      v("近い", "ちかい", { adjGroup: "i_adj" }), v("近く", "ちかく"),
      v("急", "きゅう", { adjGroup: "na_adj" }), v("急に", "きゅうに"),
    ];
    const words = (t: string) => wordsInText(t, vocab4).map((c) => c.word);
    expect(words("生まれた町")).toEqual(["生まれる"]);
    expect(words("元気になりました")).toEqual(["元気"]);
    expect(words("駅の近くにある")).toEqual(["近く"]);
    expect(words("急に雨が降った")).toEqual(["急に"]);
    expect(words("それが気になった")).toEqual(["気になる"]);
  });
  it("〜る 동사는 어간만으로도 찾고, 다른 말에 걸친 단어는 뺀다", () => {
    const vocab5 = [
      v("片付く", "かたづく", { verbGroup: "godan" }), v("片付ける", "かたづける", { verbGroup: "ichidan" }),
      v("この方", "このかた"), v("方法", "ほうほう"),
    ];
    const words = (t: string) => wordsInText(t, vocab5).map((c) => c.word);
    expect(words("{片付|かたづ}けもします")).toEqual(["片付ける"]);
    expect(words("この{方法|ほうほう}なら")).toEqual(["方法"]);
  });
  it("reads furigana markup and skips a word hidden inside one ruby group (今日中 ≠ 中)", () => {
    const vocab2 = [...vocab, v("中", "なか")];
    expect(wordsInText("{今日中|きょうじゅう}に{帰|かえ}ります", vocab2).map((c) => c.word)).toEqual(["帰る"]);
    expect(wordsInText("{箱|はこ}の{中|なか}", vocab2).map((c) => c.word)).toEqual(["中"]);
  });
  it("같은 글자라도 후리가나가 다르면 다른 단어다", () => {
    const vocab3 = [v("行う", "おこなう", { verbGroup: "godan" }), v("行く", "いく", { verbGroup: "godan" }), v("十分", "じゅうぶん")];
    expect(wordsInText("{昨日|きのう}{行|い}った。{十分|じゅっぷん}", vocab3).map((c) => c.word)).toEqual(["行く"]);
    expect(wordsInText("{会議|かいぎ}を{行|おこな}った", vocab3).map((c) => c.word)).toEqual(["行う"]);
  });
});

describe("passagesByWord", () => {
  it("단어 → 그 단어가 나오는 글 (활용된 꼴 포함)", async () => {
    const { PASSAGES } = await import("@/lib/passages");
    const { passagesByWord } = await import("@/lib/passage-words");
    const { readdirSync, readFileSync } = await import("node:fs");
    const path = await import("node:path");
    const dir = path.join(__dirname, "..", "data", "seeds");
    const vocab = readdirSync(dir)
      .filter((f) => f.startsWith("vocab-") && f.endsWith(".json"))
      .flatMap((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")));
    const t0 = performance.now();
    const index = passagesByWord(PASSAGES, vocab);
    const ms = performance.now() - t0;
    expect(index.get("話し合う")).toContain("rd43"); // 話し合った
    expect(index.get("早退")).toContain("rd51");
    expect(passagesByWord(PASSAGES, vocab)).toBe(index); // 같은 단어장이면 다시 만들지 않는다
    expect(ms).toBeLessThan(2000);
  });
});
