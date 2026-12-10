import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { CONFUSABLES, confusableFor } from "@/lib/confusables";
import { VOCAB_NUANCES } from "@/lib/vocab-nuance";
import { PARTICLE_INFO } from "@/lib/particle-info";

const grammarIds = new Set<string>(
  readdirSync("data")
    .filter((f) => f.startsWith("grammar-") && f.endsWith(".json"))
    .flatMap((f) => (JSON.parse(readFileSync(`data/${f}`, "utf8")) as { id: string }[]).map((c) => c.id)),
);
// 常用漢字 2,136 (data/joyo.json)
const allowedKanji = new Set(Object.keys(JSON.parse(readFileSync("data/joyo.json", "utf8")) as object));
const KANJI = /[一-鿿]/g;

describe("CONFUSABLES", () => {
  it("has 20-40 pairs", () => {
    expect(CONFUSABLES.length).toBeGreaterThanOrEqual(20);
    expect(CONFUSABLES.length).toBeLessThanOrEqual(40);
  });

  it("refs exist, never self-pair, sides are non-empty", () => {
    for (const { kind, a, b } of CONFUSABLES) {
      expect(a.ref).not.toBe(b.ref);
      for (const s of [a, b]) {
        if (kind === "grammar") expect(grammarIds.has(s.ref), s.ref).toBe(true);
        else expect(PARTICLE_INFO[s.ref], s.ref).toBeDefined();
        for (const v of [s.label, s.diff, s.jp, s.ko]) expect(v.trim()).not.toBe("");
        expect(s.jp).toMatch(/\[\[.+\]\]/);
      }
    }
  });

  it("no duplicate pairs and every pair is reachable from some card", () => {
    const seen = new Set<string>();
    for (const { kind, a, b } of CONFUSABLES) {
      const key = [kind, ...[a.ref, b.ref].sort()].join("|");
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
      const reach = [a.ref, b.ref].some((r) => confusableFor(kind, r)?.other.ref === (r === a.ref ? b.ref : a.ref));
      expect(reach, key).toBe(true);
    }
  });

  it("all kanji stay inside the taught 常用漢字", () => {
    for (const { a, b } of CONFUSABLES) {
      for (const s of [a, b]) {
        for (const ch of (s.jp + s.label).match(KANJI) ?? []) {
          expect(allowedKanji.has(ch), `${ch} in ${s.jp}`).toBe(true);
        }
      }
    }
  });

  it("confusableFor orients own side first and returns null when absent", () => {
    expect(confusableFor("grammar", "pattern-youni")?.self.ref).toBe("pattern-youni");
    expect(confusableFor("grammar", "pattern-nope")).toBeNull();
  });
});

describe("VOCAB_NUANCES", () => {
  const vocabWords = new Set<string>(
    readdirSync("data/seeds")
      .filter((f) => f.startsWith("vocab-") && f.endsWith(".json"))
      .flatMap((f) => (JSON.parse(readFileSync(`data/seeds/${f}`, "utf8")) as { word: string }[]).map((c) => c.word)),
  );

  it("refs are vocab words, each word in one pair only, examples mark the word", () => {
    const seen = new Set<string>();
    for (const { kind, a, b } of VOCAB_NUANCES) {
      expect(kind).toBe("vocab");
      for (const s of [a, b]) {
        expect(vocabWords.has(s.ref), s.ref).toBe(true);
        expect(seen.has(s.ref), `${s.ref} twice`).toBe(false);
        seen.add(s.ref);
        expect(s.jp).toMatch(/\[\[.+\]\]/);
        for (const v of [s.diff, s.ko]) expect(v.trim()).not.toBe("");
        for (const ch of (s.jp + s.label).match(KANJI) ?? []) expect(allowedKanji.has(ch), `${ch} in ${s.jp}`).toBe(true);
      }
    }
  });

  it("confusableFor finds the vocab partner", () => {
    expect(confusableFor("vocab", "借りる")?.other.ref).toBe("貸す");
    expect(confusableFor("vocab", "貸す")?.other.ref).toBe("借りる");
    expect(confusableFor("vocab", "借りる")).not.toBeNull();
    expect(confusableFor("grammar", "借りる")).toBeNull();
  });
});
