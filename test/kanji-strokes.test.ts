import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { loadStrokes, shardOf, strokeStart, STROKE_SHARDS } from "@/lib/kanji-strokes";

describe("kanji strokes", () => {
  it("every jōyō kanji has strokes in its shard", () => {
    const joyo = Object.keys(JSON.parse(readFileSync("data/joyo.json", "utf8")));
    const shards = Array.from({ length: STROKE_SHARDS }, (_, i) =>
      JSON.parse(readFileSync(`data/kanji-strokes/${String(i).padStart(2, "0")}.json`, "utf8")),
    );
    for (const k of joyo) expect(shards[shardOf(k)][k]?.length ?? 0, k).toBeGreaterThan(0);
  });

  it("loads strokes in writing order", async () => {
    expect((await loadStrokes("一"))?.length).toBe(1);
    expect((await loadStrokes("語"))?.length).toBe(14);
    expect(await loadStrokes("A")).toBeNull();
  });

  it("finds a stroke's start point", () => {
    expect(strokeStart("M14,24.2c2.4,0.6")).toEqual([14, 24.2]);
    expect(strokeStart("M-1 2.5L3,4")).toEqual([-1, 2.5]);
    expect(strokeStart("c1,2")).toBeNull();
  });
});
