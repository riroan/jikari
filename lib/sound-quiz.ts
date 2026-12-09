import { generateChoices } from "./data";
import { soundSeries } from "./kanji-parts";
import { seededRandom } from "./prng";
import type { KanjiCard } from "./types";

export interface SoundSeriesQuiz {
  /** 문제로 보여 줄 한자들 — 카드 한자가 맨 앞, 같은 소리 계열 최대 3자 */
  kanji: string[];
  correct: string;
  choices: string[];
}

/**
 * 「이 한자들의 공통 음독은?」 — 형성자 계열(晴·青·清 → せい)을 한 번에 묶어 소리 부품을 익힌다.
 * 계열이 둘 이상 모이지 않으면 null. 오답은 다른 한자의 음독 중 글자 수가 같은 것 위주.
 */
export function generateSoundSeriesQuiz(
  card: KanjiCard,
  byKanji: ReadonlyMap<string, KanjiCard>,
  pool: readonly string[],
  seed: number,
): SoundSeriesQuiz | null {
  const group = soundSeries(card, byKanji, pool).find((g) => g.kanji.length >= 2);
  if (!group) return null;
  const correct = group.reading;
  const rnd = seededRandom(seed);
  const others = new Set<string>();
  for (const k of byKanji.values()) for (const r of k.onReadings) if (r !== correct && !card.onReadings.includes(r)) others.add(r);
  const all = [...others];
  const sameLen = all.filter((r) => r.length === correct.length);
  const pickFrom = sameLen.length >= 3 ? sameLen : all;
  const distractors: string[] = [];
  while (distractors.length < 3 && pickFrom.length > distractors.length) {
    const r = pickFrom[Math.floor(rnd() * pickFrom.length)];
    if (!distractors.includes(r)) distractors.push(r);
  }
  if (distractors.length < 3) return null;
  return { kanji: [card.kanji, ...group.kanji.slice(0, 3)], ...generateChoices(correct, distractors, seed) };
}
