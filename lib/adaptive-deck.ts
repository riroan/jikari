import { weightedShuffleIds } from "./deck";
import { cardKey } from "./srs";
import type { CardMode, LearningState } from "./types";
import { freshShare } from "./word-frequency";

/**
 * 연습·랭크전의 덱: 상자·난이도 가중 섞기(weightedShuffleIds)에, 처음 보는 드문 카드를 덜 내는 몫을 얹는다.
 * 공부 화면은 섞지 않는다 (lib/study-order).
 */
export function adaptiveDeck(o: {
  mode: CardMode;
  /** 쉬는 카드를 뺀 목록 */
  ids: readonly string[];
  seed: number;
  rating: number;
  difficultyOf: (id: string) => number;
  /** 빈도를 아는 과목만 (한자·단어·문장) */
  freqOf?: (id: string) => number | undefined;
  /** 학습 기록의 카드 id가 목록의 id와 다를 때 (문법의 `pattern:` 접두사) */
  cardIdOf?: (id: string) => string;
  getBox: (mode: CardMode, id: string) => 1 | 2 | 3 | 4 | 5;
  states: Readonly<Record<string, LearningState | undefined>>;
}): string[] {
  const cardId = o.cardIdOf ?? ((id: string) => id);
  const freqOf = o.freqOf;
  const seen = (id: string) => (o.states[cardKey(o.mode, cardId(id))]?.lastReviewed ?? 0) > 0;
  return weightedShuffleIds(o.ids, (id) => o.getBox(o.mode, cardId(id)), o.seed, {
    difficultyOf: o.difficultyOf,
    rating: o.rating,
    shareOf: freqOf && ((id) => (seen(id) ? 1 : freshShare(freqOf(id)))),
  });
}
