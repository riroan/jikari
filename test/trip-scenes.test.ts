import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { STAFF_LINES, TRIP_SCENES, isSurvival, sceneCards } from "@/lib/trip-scenes";
import type { ExpressionCard } from "@/lib/types";

const dir = path.join(process.cwd(), "data/seeds");
const cards = readdirSync(dir)
  .filter((f) => f.startsWith("expressions") && f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as ExpressionCard[]);

describe("trip scenes", () => {
  it.each(TRIP_SCENES.map((s) => [s.id, s] as const))("%s 장면에 연습할 표현이 5개 이상 있다", (_, scene) => {
    expect(sceneCards(scene, cards).length).toBeGreaterThanOrEqual(5);
  });

  it("점원이 하는 말은 어느 장면에도 들어가지 않는다", () => {
    for (const scene of TRIP_SCENES) for (const c of sceneCards(scene, cards)) expect(STAFF_LINES.has(c.id), c.id).toBe(false);
  });

  it("되묻기 장면은 생존 묶음과 같다", () => {
    const repair = TRIP_SCENES.find((s) => s.id === "repair")!;
    expect(sceneCards(repair, cards).every((c) => isSurvival(c.id))).toBe(true);
  });

  it("점원 말 목록은 실제 표현 카드를 가리킨다", () => {
    const ids = new Set(cards.map((c) => c.id));
    for (const id of STAFF_LINES) expect(ids.has(id), id).toBe(true);
  });
});
