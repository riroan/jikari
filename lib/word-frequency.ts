/**
 * 단어가 실제로 얼마나 자주 쓰이는지 — 같은 JLPT 레벨 안에서 무엇을 먼저 배울지 정한다.
 * N3만 1,800개라 섞기만 하면 情報·方法보다 遺失届가 먼저 나온다.
 *
 * 값은 `data/vocab-freq.json`(Zipf × 10)이고 서버가 카드에 `freq`로 얹어 보낸다.
 */

/** 이보다 자주 쓰이는 말은 모두 같게 친다. */
const COMMON = 50;
/** 네 칸(Zipf 0.4)씩 묶는다 — 묶음 안에서는 섞인 순서가 남아 매번 똑같은 줄이 되지 않는다. */
const STEP = 4;
/** JLPT 한 단계(250)를 넘지 않게 — 드문 N4가 흔한 N3보다 뒤로 밀리지는 않는다. */
const MAX_RARITY = 240;
/** 빈도를 모르는 단어는 중간쯤으로 친다. */
const UNKNOWN = 42;

/** 드문 만큼 뒤로 미는 거리(실력 점수 단위). 흔한 말은 0. */
export function rarity(freq: number | undefined): number {
  const steps = Math.ceil((COMMON - (freq ?? UNKNOWN)) / STEP);
  return Math.min(MAX_RARITY, Math.max(0, steps) * 32);
}

/** 퀴즈에서 처음 보는 단어가 뽑힐 몫: 흔한 말은 1, 아주 드문 말은 0.2. */
export const freshShare = (freq: number | undefined): number => 1 - rarity(freq) / 300;
