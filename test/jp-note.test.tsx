import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { JpNote } from "@/components/JpNote";

describe("JpNote", () => {
  it("turns 漢字(かな) into ruby and keeps the Korean", () => {
    const { container } = render(<JpNote text="一人(ひとり)만 특수하고 三人(さんにん)부터" />);
    const rubies = container.querySelectorAll("ruby");
    expect(rubies.length).toBe(2);
    expect(rubies[0].textContent).toContain("一人");
    expect(container.textContent).toContain("만 특수하고");
    expect(container.textContent).not.toContain("(");
  });
  it("puts Japanese runs in lang=ja spans", () => {
    const { container } = render(<JpNote text="「ぐらい」는 대략" />);
    expect(container.querySelector('[lang="ja"]')?.textContent).toBe("ぐらい");
  });
});
