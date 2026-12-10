import { describe, expect, it } from "vitest";
import joyo from "../data/joyo.json";
import { MINIMAL_PAIRS, PAIR_KIND_KO } from "@/lib/minimal-pairs";

describe("MINIMAL_PAIRS", () => {
  it("has unique ids, two different sounds per pair, and a label for every kind", () => {
    expect(new Set(MINIMAL_PAIRS.map((p) => p.id)).size).toBe(MINIMAL_PAIRS.length);
    for (const p of MINIMAL_PAIRS) {
      expect(p.a.kana, p.id).not.toBe(p.b.kana);
      expect(PAIR_KIND_KO[p.kind], p.id).toBeTruthy();
    }
  });

  it("writes words with 常用漢字 only", () => {
    const outside = MINIMAL_PAIRS.flatMap((p) => [...p.a.word, ...p.b.word]).filter(
      (ch) => /[一-鿿]/.test(ch) && !(ch in joyo),
    );
    expect(outside).toEqual([]);
  });
});
