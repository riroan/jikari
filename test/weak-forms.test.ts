import { describe, expect, it } from "vitest";
import { weakForms, type ReviewLogEntry } from "@/lib/review-log";

const now = 100 * 86_400_000;
const e = (k: string, ok: boolean, daysAgo = 1): ReviewLogEntry => ({ k, ok, t: now - daysAgo * 86_400_000, m: "t", b: 1 });
const many = (k: string, ok: number, miss: number, daysAgo = 1) => [
  ...Array.from({ length: ok }, () => e(k, true, daysAgo)),
  ...Array.from({ length: miss }, () => e(k, false, daysAgo)),
];
const FORMS = ["causative", "passive", "potential"] as const;

describe("weakForms", () => {
  it("lists forms below the bar, weakest first, from the key's last segment", () => {
    const log = [
      ...many("conjugation:v1:causative", 1, 4),
      ...many("conjugation:v2:passive", 3, 3),
      ...many("conjugation:v3:potential", 9, 1),
    ];
    expect(weakForms(log, "conjugation", FORMS, now)).toEqual([
      { form: "causative", n: 5, accuracy: 20 },
      { form: "passive", n: 6, accuracy: 50 },
    ]);
  });

  it("ignores other modes, unknown forms (basic bucket), old answers and thin samples", () => {
    const log = [
      ...many("adjective:a1:causative", 0, 9),
      ...many("conjugation:v1:basic", 0, 9),
      ...many("conjugation:v1:passive", 0, 9, 40),
      ...many("conjugation:v1:potential", 0, 4),
    ];
    expect(weakForms(log, "conjugation", FORMS, now)).toEqual([]);
  });
});
