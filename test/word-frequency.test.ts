import { describe, expect, it } from "vitest";
import freq from "@/data/vocab-freq.json";
import { weightedShuffleIds } from "@/lib/deck";
import { freshWords } from "@/lib/today";
import { freshShare, rarity } from "@/lib/word-frequency";

const F = freq as Record<string, number>;

describe("word-frequency — 자주 쓰는 단어 먼저", () => {
  it("흔한 말은 0, 드물수록 멀지만 JLPT 한 단계(250)는 넘지 않는다", () => {
    expect(rarity(60)).toBe(0);
    expect(rarity(50)).toBe(0);
    expect(rarity(40)).toBeLessThan(rarity(30));
    expect(rarity(0)).toBeLessThan(250);
    expect(rarity(undefined)).toBe(rarity(42));
    expect(freshShare(60)).toBe(1);
    expect(freshShare(0)).toBeGreaterThan(0);
  });

  it("자료: 흔한 말이 같은 레벨의 드문 말보다 높다", () => {
    expect(F["情報"]).toBeGreaterThan(F["遺失届"] + 15);
    expect(F["食べる"]).toBeGreaterThan(F["甘やかす"]);
    expect(F["洗う"]).toBeGreaterThan(35); // 활용된 꼴(洗っ)까지 세어서
    expect(Object.keys(F).length).toBeGreaterThan(4500);
  });

  it("오늘의 새 단어: 같은 레벨에서 자주 쓰는 것부터, 레벨 순서는 지킨다", () => {
    const w = (id: string, difficulty: number, f?: number) => ({ id, word: id, difficulty, freq: f });
    const out = freshWords([w("드문N3", 1500, 20), w("흔한N1", 2000, 60), w("흔한N3", 1500, 55), w("드문글", 1500, 20)], {}, 1500, new Set(["드문글"]));
    expect(out.map((x) => x.id)).toEqual(["드문글", "흔한N3", "드문N3", "흔한N1"]);
  });

  it("퀴즈: shareOf로 덜 뽑는다", () => {
    const ids = Array.from({ length: 400 }, (_, i) => `${i % 2 ? "흔함" : "드묾"}${i}`);
    const deck = weightedShuffleIds(ids, () => 1, 7, {
      difficultyOf: () => 1000,
      rating: 1000,
      shareOf: (id) => (id.startsWith("흔함") ? 1 : 0.2),
    });
    const common = deck.filter((id) => id.startsWith("흔함")).length;
    expect(common).toBeGreaterThan((deck.length - common) * 3);
  });
});
