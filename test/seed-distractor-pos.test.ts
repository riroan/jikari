import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { posFromGroups, samePlace, type Pos } from "@/lib/distractor-pos";

/**
 * 시드 가져오기(scripts/add-sentence.ts)가 배포 때 거는 선지 품사 검사를 미리 돌린다.
 * 단어 품사는 운영 DB 대신 vocab 시드에서 — 배포 도중이 아니라 커밋 전에 걸리게.
 */
describe("sentence seed distractors fit the blank's place", () => {
  const dir = path.join(process.cwd(), "data/seeds");
  const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
  const known = new Map<string, Pos>();
  for (const f of files.filter((x) => x.startsWith("vocab-")))
    for (const v of JSON.parse(readFileSync(path.join(dir, f), "utf8")) as { word: string; verbGroup?: string; adjGroup?: string }[])
      known.set(v.word, posFromGroups(v.verbGroup, v.adjGroup));

  it("모든 문장·조사 시드의 선지가 정답과 같은 자리에 들어간다", () => {
    const bad: string[] = [];
    for (const f of files.filter((x) => x.startsWith("sentences-") || x.startsWith("particles-")))
      for (const c of JSON.parse(readFileSync(path.join(dir, f), "utf8")) as { id: string; blank?: string; distractors?: string[] }[]) {
        if (!c.blank) continue;
        const off = (c.distractors ?? []).filter((d) => !samePlace(c.blank!, d, known));
        if (off.length) bad.push(`${f} ${c.id}: ${c.blank} vs ${off.join(", ")}`);
      }
    expect(bad).toEqual([]);
  });

  it("な형용사는 명사·い형용사와 맞고, 동사와는 안 맞는다", () => {
    const k = new Map<string, Pos>([["心配", "na"], ["感謝", "n"], ["遠い", "adj"], ["食べる", "v"]]);
    expect(samePlace("心配", "感謝", k)).toBe(true);
    expect(samePlace("心配", "遠い", k)).toBe(true);
    expect(samePlace("心配", "食べる", k)).toBe(false);
    expect(samePlace("感謝", "遠い", k)).toBe(false);
    expect(samePlace("心配", "{食|た}べる", k)).toBe(false); // 후리가나를 단 선지도 같은 단어로 본다
  });
});
