import { describe, expect, test } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { compoundParts, compoundWordsFor } from "@/lib/compound-verbs";
import type { VocabCard } from "@/lib/types";

const dir = path.join(__dirname, "..", "data", "seeds");
const vocab = readdirSync(dir)
  .filter((f) => f.startsWith("vocab-") && f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as VocabCard[]);
const byWord = new Map(vocab.map((v) => [v.word, v]));
const parts = (w: string) => compoundParts(byWord.get(w)!, vocab);

describe("compoundParts", () => {
  test("ます형 어간 + 뒷동사로 나눈다", () => {
    expect(parts("話し合う")).toMatchObject({ stem: "話し", suffix: "合う", head: { word: "話す" } });
    expect(parts("乗り換える")).toMatchObject({ stem: "乗り", suffix: "換える", head: { word: "乗る" } });
    // 降り는 降る(ふる)의 어간 — 降りる(おりる)가 아니다
    expect(parts("降り出す")).toMatchObject({ head: { word: "降る" } });
    expect(parts("見直す")).toMatchObject({ stem: "見", suffix: "直す", head: { word: "見る" } });
  });

  test("복합동사가 아니면 나누지 않는다", () => {
    expect(parts("出かける")).toBeNull();
    expect(parts("間に合う")).toBeNull();
    expect(parts("話す")).toBeNull();
  });

  test("문형 카드에서 그 짜임의 단어를 모은다", () => {
    const words = compoundWordsFor("pattern-au", vocab).map((v) => v.word);
    expect(words).toEqual(expect.arrayContaining(["話し合う", "助け合う", "付き合う"]));
    expect(words).not.toContain("間に合う");
    expect(compoundWordsFor("pattern-tate", vocab)).toEqual([]);
  });
});
