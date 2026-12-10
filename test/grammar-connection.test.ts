import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { GRAMMAR_CONNECTION, meaningWithoutFormula } from "@/lib/grammar-connection";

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

describe("meaningWithoutFormula", () => {
  it("drops a leading formula sentence the 接続 line already shows", () => {
    expect(meaningWithoutFormula("pattern-ippou-da", "동사 사전형 + 一方だ. 상황이 한쪽으로 계속 변해 갈 때")).toBe(
      "상황이 한쪽으로 계속 변해 갈 때",
    );
    expect(meaningWithoutFormula("pattern-shidai", "동사 ます형(ます를 뺀 형태) + 次第. ~가 끝나면 바로")).toBe("~가 끝나면 바로");
  });

  it("keeps a first sentence that carries meaning, and cards without a rule", () => {
    const withMeaning = "명사 + 向き: 성질이 ~에 잘 맞다. 뒤에 명사가 오면 〜向きの";
    expect(meaningWithoutFormula("pattern-muki", withMeaning)).toBe(withMeaning);
    expect(meaningWithoutFormula("pattern-no-such-card", "명사 + の. 소유")).toBe("명사 + の. 소유");
    expect(meaningWithoutFormula("pattern-ippou-da", "동사 사전형 + 一方だ")).toBe("동사 사전형 + 一方だ");
  });
});
