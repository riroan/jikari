import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { GRAMMAR_CONNECTION } from "@/lib/grammar-connection";

const patterns = readdirSync("data")
  .filter((f) => f.startsWith("grammar-") && f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(`data/${f}`, "utf8")) as { id: string; type: string }[])
  .filter((c) => c.type === "pattern");

describe("GRAMMAR_CONNECTION", () => {
  it("covers every pattern card and nothing else", () => {
    const ids = new Set(patterns.map((c) => c.id));
    expect(Object.keys(GRAMMAR_CONNECTION).filter((id) => !ids.has(id))).toEqual([]);
    expect([...ids].filter((id) => !(id in GRAMMAR_CONNECTION))).toEqual([]);
  });

  it("each rule names what it attaches to and the joining part", () => {
    for (const [id, rule] of Object.entries(GRAMMAR_CONNECTION)) {
      if (rule === null) continue;
      expect(rule.trim(), id).not.toBe("");
      expect(rule, id).toMatch(/동사|형용사|명사|보통형|문장/);
    }
  });
});
