import { inflectionsOf } from "./inflect";
import type { VocabCard } from "./types";

/**
 * 단원 키워드 맞추기 (scripts/import-chapters). 글자가 아니라 낱말로 맞춘다 —
 * 그냥 포함 여부로 보면 강이 건강에, 역이 역시에, 일이 일어나다에 걸려서 단원이 남의 카드로 찬다.
 */

const words = (text: string) => text.split(/[^가-힣a-zA-Z0-9]+/).filter(Boolean);

/** 한국어 뜻(사전꼴)에 키워드가 낱말로 들어 있는가. 용언(〜다)은 통째로 같아야 한다 (들다 ≠ 힘들다). */
export function meaningHasKeyword(meaning: string, k: string): boolean {
  return words(meaning).some((w) => w === k || (k.length > 1 && !k.endsWith("다") && (w.startsWith(k) || w.endsWith(k))));
}

/** 빈칸이 이 단어들(원형이나 활용형) 중 하나인 문장인가 — 단원에는 그 단원 단어를 묻는 문장만 넣는다. */
export function blankSurfaces(cards: readonly VocabCard[]): Set<string> {
  return new Set(cards.flatMap((c) => [c.word, ...inflectionsOf(c).map((i) => i.surface)]));
}

/** 설정에 적은 단어 → 카드 id. id가 단어와 다른 카드도 있다 (「グラス(食器)」 — DB 정렬에서 クラス와 겹쳐서). */
export function vocabIdsFor(word: string, vocab: ReadonlyMap<string, { id: string; word: string }>): string[] {
  if (vocab.has(word)) return [word];
  return [...vocab.values()].filter((v) => v.word === word).map((v) => v.id);
}
