import { describe, expect, it } from "vitest";
import { formsFor, KEIGO_VERBS } from "@/lib/conjugation";
import { ALL_CONJUGATION_FORMS, BASIC_FORMS } from "@/lib/types";

describe("formsFor", () => {
  it("asks keigo verbs only the four basic forms", () => {
    expect(formsFor("申し上げる")).toEqual(BASIC_FORMS);
    expect(formsFor("いらっしゃる")).toEqual(BASIC_FORMS);
    expect(formsFor("食べる")).toEqual(ALL_CONJUGATION_FORMS);
    expect(KEIGO_VERBS.has("ご覧になる")).toBe(true);
  });
});
