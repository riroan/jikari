import parts from "../data/kanji-parts.json";

/**
 * 한자 구성요소(부품). data/kanji-parts.json은 KanjiVG(CC BY-SA 3.0, Ulrich Apel)의
 * 구성 트리에서 상용한자의 한 단계 아래 부품만 뽑은 것이다 (語 → 言 + 吾).
 * 부품으로 나눠 배우는 쪽이 통째로 외우는 것보다 낫다는 연구가 있어 공부 카드에 보여 준다.
 */
const TABLE = parts as Record<string, string[]>;

export function partsOf(kanji: string): string[] {
  return TABLE[kanji] ?? [];
}

/** 부품이 몇 개의 상용한자에 쓰이는지 — 드문 부품을 공유할수록 의미 있는 묶음이다. */
const FREQ = (() => {
  const m = new Map<string, number>();
  for (const ps of Object.values(TABLE)) for (const p of new Set(ps)) m.set(p, (m.get(p) ?? 0) + 1);
  return m;
})();

/**
 * 같은 부품을 쓰는 다른 한자 (pool 안에서, 최대 limit자). 드문 부품을 공유할수록 먼저
 * (像이면 亻보다 象을 공유하는 한자). 부품 자체가 한자로 pool에 있으면 맨 앞 (像 → 象).
 */
export function sharingParts(kanji: string, pool: readonly string[], limit = 4): string[] {
  const mine = new Set(partsOf(kanji));
  if (mine.size === 0) return [];
  const weight = (p: string) => 1 / (FREQ.get(p) ?? 1);
  return pool
    .filter((k) => k !== kanji)
    .map((k) => {
      const shared = partsOf(k).filter((p) => mine.has(p));
      const self = mine.has(k) ? 10 : 0; // 부품이 곧 이 한자
      return { k, score: self + shared.reduce((sum, p) => sum + weight(p), 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.k);
}
