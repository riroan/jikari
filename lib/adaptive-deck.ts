import { shuffleIds, weightedShuffleIds } from "./deck";
import { cardKey } from "./srs";
import type { CardMode, LearningState } from "./types";
import { freshShare, rarity } from "./word-frequency";

/**
 * 과목 화면의 덱.
 *
 * - 공부: 아직 안 본 카드 먼저, 그중 실력에 가깝고 자주 쓰이는 것부터. 그냥 섞으면 처음 온 사람이
 *   璽이나 懇親会부터 만난다. 이미 공부한 카드는 뒤로 — 때가 되면 복습이 부른다.
 * - 퀴즈: 상자·난이도 가중 섞기(weightedShuffleIds)에, 처음 보는 드문 카드를 덜 내는 몫을 얹는다.
 */
export function adaptiveDeck(o: {
  mode: CardMode;
  /** 쉬는 카드를 뺀 목록 */
  ids: readonly string[];
  study: boolean;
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
  if (!o.study)
    return weightedShuffleIds(o.ids, (id) => o.getBox(o.mode, cardId(id)), o.seed, {
      difficultyOf: o.difficultyOf,
      rating: o.rating,
      shareOf: freqOf && ((id) => (seen(id) ? 1 : freshShare(freqOf(id)))),
    });
  return shuffleIds(o.ids, o.seed)
    .map((id) => ({
      id,
      rank: (seen(id) ? 10_000 : 0) + Math.abs(o.difficultyOf(id) - o.rating) + (freqOf ? rarity(freqOf(id)) : 0),
    }))
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.id);
}
