import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nonJoyoChars } from "@/lib/joyo";
import { parseMarkup, stripMarkup } from "@/lib/jp-markup";
import { SPELLED_WORDS, kanjiSpelling, kanjiSpellingPlain } from "@/lib/kanji-spelling";
import { relatedByKanji, wordsWithKanji } from "@/lib/kanji-words";
import type { VocabCard } from "@/lib/types";

const vocab = readdirSync("data/seeds")
  .filter((f) => f.startsWith("vocab-"))
  .flatMap((f) => JSON.parse(readFileSync(`data/seeds/${f}`, "utf8")) as VocabCard[]);
const byWord = new Map(vocab.map((v) => [v.word, v]));

describe("kanjiSpelling", () => {
  it("단어장에 있는 가나 단어만, 후리가나를 읽으면 그 단어가 되고, 상용한자만", () => {
    for (const w of SPELLED_WORDS) {
      const ruby = kanjiSpelling(w)!;
      expect(byWord.has(w), w).toBe(true);
      expect(ruby.replace(/\{[^|}]+\|([^}]*)\}/g, "$1"), w).toBe(w);
      expect(nonJoyoChars(stripMarkup(parseMarkup(ruby))), w).toEqual([]);
    }
  });
  it("없는 단어는 null", () => {
    expect(kanjiSpelling("ところ")).toBeNull();
    expect(kanjiSpellingPlain("toString")).toBeNull();
  });
});

describe("한자별 단어에 가나 단어도 나온다", () => {
  it("匂 → 匂い (카드는 におい 그대로)", () => {
    const [w] = wordsWithKanji("匂", vocab);
    expect(w).toMatchObject({ id: byWord.get("におい")!.id, word: "匂い", ruby: "{匂|にお}い" });
  });
  it("한자 표기 카드가 따로 있으면 겹쳐 넣지 않는다 (早速)", () => {
    const ids = wordsWithKanji("速", vocab, 99).map((w) => w.word);
    expect(ids.filter((w) => w === "早速").length).toBeLessThanOrEqual(1);
  });
  it("자기 자신을 관련 단어로 내지 않는다", () => {
    const nioi = byWord.get("におい")!;
    expect(relatedByKanji(nioi, vocab).some((w) => w.id === nioi.id)).toBe(false);
  });
});
