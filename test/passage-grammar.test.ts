import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PASSAGE_GRAMMAR } from "@/lib/passage-grammar";
import { passageById } from "@/lib/passages";

const patterns = new Set(
  readdirSync("data")
    .filter((f) => f.startsWith("grammar-") && f.endsWith(".json"))
    .flatMap((f) => JSON.parse(readFileSync(`data/${f}`, "utf8")) as { id: string; type: string }[])
    .filter((c) => c.type === "pattern")
    .map((c) => c.id),
);

describe("PASSAGE_GRAMMAR", () => {
  it("points at real passages and pattern cards, at most 4 each", () => {
    for (const [pid, ids] of Object.entries(PASSAGE_GRAMMAR)) {
      expect(passageById.has(pid), pid).toBe(true);
      expect(ids.length, pid).toBeLessThanOrEqual(4);
      expect(new Set(ids).size, pid).toBe(ids.length);
      for (const id of ids) expect(patterns.has(id), `${pid}: ${id}`).toBe(true);
    }
  });

  it("gives every pattern card at least one passage (문법 카드의 「글에서 보기」)", () => {
    const used = new Set(Object.values(PASSAGE_GRAMMAR).flat());
    expect([...patterns].filter((id) => !used.has(id))).toEqual([]);
  });
});

describe("passagesUsing", () => {
  it("lists every passage that names the pattern, in passage order", async () => {
    const { passagesUsing } = await import("@/lib/passage-grammar");
    const ids = passagesUsing("pattern-sasete-itadaku");
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(PASSAGE_GRAMMAR[id]).toContain("pattern-sasete-itadaku");
    expect(passagesUsing("no-such-pattern")).toEqual([]);
  });
});
