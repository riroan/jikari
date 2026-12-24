import { describe, expect, it } from "vitest";
import { splitPattern } from "@/components/PatternTitle";

describe("splitPattern", () => {
  it("moves a trailing Korean note out of the title", () => {
    expect(splitPattern("〜から (이유)")).toEqual({ jp: "〜から", note: "이유" });
    expect(splitPattern("〜かも (← 〜かもしれない)")).toEqual({ jp: "〜かも (← 〜かもしれない)", note: null });
  });
  it("leaves Japanese parentheses alone", () => {
    expect(splitPattern("〜(さ)せてください")).toEqual({ jp: "〜(さ)せてください", note: null });
    expect(splitPattern("〜(さ)せてもらえますか (허락받아 하기)")).toEqual({ jp: "〜(さ)せてもらえますか", note: "허락받아 하기" });
  });
});
