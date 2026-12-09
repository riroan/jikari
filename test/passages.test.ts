import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PASSAGES } from "@/lib/passages";

const dir = path.join(__dirname, "..", "data", "seeds");
const kanji = new Set(
  readdirSync(dir)
    .filter((f) => f.startsWith("kanji-") && f.endsWith(".json"))
    .flatMap((f) => (JSON.parse(readFileSync(path.join(dir, f), "utf8")) as { kanji: string }[]).map((k) => k.kanji)),
);
const KANJI = /[一-鿿々]/;

describe("passages", () => {
  it("has unique ids and well-formed questions", () => {
    expect(new Set(PASSAGES.map((p) => p.id)).size).toBe(PASSAGES.length);
    expect(new Set(PASSAGES.map((p) => p.title)).size, "목록에서 구별되게 제목도 겹치지 않는다").toBe(PASSAGES.length);
    for (const p of PASSAGES)
      for (const q of p.questions) {
        expect(q.at, `${p.id}: ${q.q}`).toBeLessThan(p.lines.length);
        expect(new Set([q.a, ...q.wrong]).size, `${p.id}: ${q.q}`).toBe(4);
      }
  });

  it("doesn't give the answer away by length (정답만 유독 긴 선지)", () => {
    const tells: string[] = [];
    for (const p of PASSAGES)
      for (const q of p.questions)
        if (q.a.length > Math.max(...q.wrong.map((w) => w.length)) * 1.3 + 1) tells.push(`${p.id}: ${q.a}`);
    expect(tells).toEqual([]);
  });

  it("puts furigana on every kanji and stays inside the kanji cards (常用漢字)", () => {
    const bare: string[] = [];
    const missing = new Set<string>();
    for (const p of PASSAGES)
      for (const [jp] of p.lines) {
        // 마크업 밖에 남은 한자는 후리가나가 없는 것
        const outside = jp.replace(/\{[^}]*\}/g, "");
        if (KANJI.test(outside)) bare.push(`${p.id}: ${jp}`);
        for (const m of jp.matchAll(/\{([^|}]*)\|[^}]*\}/g))
          for (const ch of m[1]) if (KANJI.test(ch) && ch !== "々" && !kanji.has(ch)) missing.add(ch);
      }
    expect(bare).toEqual([]);
    expect([...missing]).toEqual([]);
  });
});
