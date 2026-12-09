import type { GrammarCard, GrammarPatternCard } from "./types";

/** 선지·문형 비교용 정규화: [[ ]] 강조, 앞의 〜/～, 공백 제거. */
function normalize(s: string): string {
  return s.replace(/\[\[|\]\]/g, "").replace(/^[〜～]/, "").trim();
}

/**
 * 문형 이름(「〜ている」, 「〜ば／〜たら」처럼 여러 형태면 각각) → 카드.
 * 오답 선지가 다른 문형과 정확히 같을 때 그 뜻을 보여 주는 데 쓴다.
 */
export function buildPatternIndex(cards: readonly GrammarCard[]): Map<string, GrammarPatternCard> {
  const index = new Map<string, GrammarPatternCard>();
  for (const c of cards) {
    if (c.type !== "pattern") continue;
    for (const part of c.pattern.split(/[／/・]/)) {
      const key = normalize(part);
      if (key && !index.has(key)) index.set(key, c);
    }
  }
  return index;
}

export function lookupPattern(
  index: ReadonlyMap<string, GrammarPatternCard>,
  choice: string,
): GrammarPatternCard | undefined {
  return index.get(normalize(choice));
}

const cache = new WeakMap<readonly GrammarCard[], Map<string, GrammarPatternCard>>();

/** 같은 카드 배열이면 인덱스를 다시 만들지 않는다(문제마다 렌더되므로). */
export function patternIndexFor(cards: readonly GrammarCard[]): Map<string, GrammarPatternCard> {
  let index = cache.get(cards);
  if (!index) {
    index = buildPatternIndex(cards);
    cache.set(cards, index);
  }
  return index;
}
