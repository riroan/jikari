/**
 * 짧은 글(lib/passages)마다 그 글에 실제로 쓰인 문형 카드 id — 결과 화면의 「이 글의 문법」.
 * 자동 탐지는 て·から처럼 흔한 조각에서 오탐이 많아 손으로 고른다 (글당 최대 4개, 수준 높은 것부터).
 */
export const PASSAGE_GRAMMAR: Record<string, string[]> = {
  rd29: ["pattern-sonkeigo-verbs", "pattern-o-ni-naru"],
  rd30: ["pattern-kenjougo-verbs", "pattern-sonkeigo-verbs"],
  rd31: ["pattern-wari-ni", "pattern-saichuu-ni"],
  rd32: ["pattern-koto-wa-nai"],
  rd33: ["pattern-o-ni-naru"],
  rd34: ["pattern-sasete-itadaku", "pattern-koto-ni-naru"],
};
