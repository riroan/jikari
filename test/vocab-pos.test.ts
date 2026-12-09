import { describe, expect, it } from "vitest";
import { matchesPos } from "@/lib/vocab-pos";

describe("matchesPos", () => {
  const verb = { verbGroup: "godan", adjGroup: "not_adj" } as const;
  const iAdj = { verbGroup: "not_verb", adjGroup: "i_adj" } as const;
  const naAdj = { verbGroup: "not_verb", adjGroup: "na_adj" } as const;
  const noun = { verbGroup: "not_verb", adjGroup: "not_adj" } as const;
  it("품사별로 정확히 하나에만 걸리고, 전체는 모두", () => {
    for (const c of [verb, iAdj, naAdj, noun]) {
      expect(matchesPos(c, "all")).toBe(true);
      const hits = (["noun", "verb", "i_adj", "na_adj"] as const).filter((p) => matchesPos(c, p));
      expect(hits).toHaveLength(1);
    }
    expect(matchesPos(verb, "verb")).toBe(true);
    expect(matchesPos(iAdj, "i_adj")).toBe(true);
    expect(matchesPos(naAdj, "na_adj")).toBe(true);
    expect(matchesPos(noun, "noun")).toBe(true);
  });
});
