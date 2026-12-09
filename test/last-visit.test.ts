import { beforeEach, describe, expect, it } from "vitest";
import { describeVisit, isLastVisit, LAST_VISIT_KEY, recordVisit } from "@/lib/last-visit";

beforeEach(() => localStorage.clear());

describe("last visit", () => {
  it("records subject screens with their query, ignores others", () => {
    recordVisit("/progress", "");
    expect(localStorage.getItem(LAST_VISIT_KEY)).toBeNull();
    recordVisit("/conjugation", "?form=te");
    expect(localStorage.getItem(LAST_VISIT_KEY)).toBe("/conjugation?form=te");
  });

  it("describes study vs quiz and validates stored values", () => {
    expect(describeVisit("/conjugation?form=te")).toBe("동사활용 퀴즈");
    expect(describeVisit("/kanji?mode=study")).toBe("한자 공부");
    expect(isLastVisit("/settings")).toBe(false);
    expect(isLastVisit("https://evil.example/kanji")).toBe(false);
  });
});
