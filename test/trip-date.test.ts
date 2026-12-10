import { describe, expect, it } from "vitest";
import { daysUntil, isTripDate, tripLabel } from "@/lib/trip-date";

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

describe("trip date", () => {
  it("남은 날은 날짜만 본다 (시각 무관)", () => {
    expect(daysUntil("2027-03-25", at(2027, 3, 24, 23))).toBe(1);
    expect(daysUntil("2027-03-25", at(2027, 3, 25, 0))).toBe(0);
    expect(daysUntil("2027-03-25", at(2026, 12, 11))).toBe(104);
  });
  it("표시: D-n → 출국일 → 현지 n일째 → (끝나면) 없음", () => {
    expect(tripLabel("", at(2027, 1, 1))).toBe("");
    expect(tripLabel("2027-03-25", at(2027, 3, 20))).toBe("D-5");
    expect(tripLabel("2027-03-25", at(2027, 3, 25))).toBe("출국일");
    expect(tripLabel("2027-03-25", at(2027, 3, 27))).toBe("현지 3일째");
    expect(tripLabel("2027-03-25", at(2027, 5, 1))).toBe("");
  });
  it("저장 값 검사", () => {
    expect(isTripDate("")).toBe(true);
    expect(isTripDate("2027-03-25")).toBe(true);
    expect(isTripDate("3월 25일")).toBe(false);
  });
});
