import { describe, expect, it } from "vitest";
import { identifyForm, isDictionaryForm } from "@/lib/identify-form";
import { conjugateAll } from "@/lib/conjugation";
import { conjugateAdjAll } from "@/lib/adjective";
import { ADJ_FORMS_FOR, ALL_CONJUGATION_FORMS } from "@/lib/types";

const verb = (f: (typeof ALL_CONJUGATION_FORMS)[number]) => conjugateAll("食べる", "たべる", "ichidan", f);

describe("identifyForm", () => {
  it("names the form a wrong verb answer actually is", () => {
    expect(identifyForm("食べて", ALL_CONJUGATION_FORMS, verb, "ta")).toBe("te");
    expect(identifyForm("たべない", ALL_CONJUGATION_FORMS, verb, "masu")).toBe("nai");
  });

  it("never returns the asked form, and null for unrelated input", () => {
    expect(identifyForm("食べた", ALL_CONJUGATION_FORMS, verb, "ta")).toBeNull();
    expect(identifyForm("のむ", ALL_CONJUGATION_FORMS, verb, "ta")).toBeNull();
    expect(identifyForm("  ", ALL_CONJUGATION_FORMS, verb, "ta")).toBeNull();
  });

  it("skips forms that throw and works for adjectives", () => {
    const adj = (f: (typeof ADJ_FORMS_FOR.i_adj)[number]) => conjugateAdjAll("高い", "たかい", "i_adj", f);
    expect(identifyForm("たかかった", ADJ_FORMS_FOR.i_adj, adj, "negative")).toBe("past");
    const throwing = (f: "a" | "b") => {
      if (f === "a") throw new Error("no");
      return ["x"];
    };
    expect(identifyForm("x", ["a", "b"] as const, throwing, "b")).toBeNull();
    expect(identifyForm("x", ["a", "b"] as const, throwing, "a")).toBe("b");
  });

  it("detects an unconjugated (dictionary) answer", () => {
    expect(isDictionaryForm("たべる", "食べる", "たべる")).toBe(true);
    expect(isDictionaryForm("食べて", "食べる", "たべる")).toBe(false);
  });
});
