import { describe, expect, it } from "vitest";
import { partsOf, sharingParts } from "@/lib/kanji-parts";

describe("kanji parts", () => {
  it("한 단계 아래 부품", () => {
    expect(partsOf("語")).toEqual(["言", "吾"]);
    expect(partsOf("時")).toEqual(["日", "寺"]);
    expect(partsOf("一")).toEqual([]);
  });
  it("같은 부품을 쓰는 한자는 자기를 빼고, 많이 겹치는 순", () => {
    const got = sharingParts("語", ["語", "話", "読", "日", "悟"]);
    expect(got).not.toContain("語");
    expect(got).toContain("話");
    expect(got).toContain("読");
  });
});

describe("드문 부품 우선", () => {
  it("像은 亻만 겹치는 한자보다 象 자체와 象을 쓰는 한자를 먼저", () => {
    const got = sharingParts("像", ["仕", "仮", "価", "件", "象", "体"]);
    expect(got[0]).toBe("象");
  });
});
