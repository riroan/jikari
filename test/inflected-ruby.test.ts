import { describe, expect, it } from "vitest";
import { inflectedRuby } from "@/lib/inflected-ruby";
import type { VocabCard } from "@/lib/types";

const v = (word: string, ruby: string) => ({ id: word, word, ruby }) as unknown as VocabCard;

describe("inflectedRuby", () => {
  it("keeps the kanji ruby and swaps the okurigana", () => {
    expect(inflectedRuby(v("止める", "{止|と}める"), "止めます")).toBe("{止|と}めます");
    expect(inflectedRuby(v("開く", "{開|あ}く"), "開いて")).toBe("{開|あ}いて");
  });
  it("handles multi-kanji heads", () => {
    expect(inflectedRuby(v("勉強する", "{勉|べん}{強|きょう}する"), "勉強して")).toBe("{勉|べん}{強|きょう}して");
  });
  it("keeps ruby on kanji after inner okurigana", () => {
    expect(inflectedRuby(v("召し上がる", "{召|め}し{上|あ}がる"), "召し上がります")).toBe("{召|め}し{上|あ}がります");
  });
  it("returns null when the surface does not start with the kanji part", () => {
    expect(inflectedRuby(v("止める", "{止|と}める"), "とめます")).toBeNull();
    expect(inflectedRuby(v("ある", "ある"), "あった")).toBeNull();
  });
});
