/**
 * 짧은 글(lib/passages)마다 그 글에 실제로 쓰인 문형 카드 id — 결과 화면의 「이 글의 문법」.
 * 자동 탐지는 て·から처럼 흔한 조각에서 오탐이 많아 손으로 고른다 (글당 최대 4개, 수준 높은 것부터).
 */
export const PASSAGE_GRAMMAR: Record<string, string[]> = {
  rd01: ["pattern-tara", "pattern-ku-naru"],
  rd02: ["pattern-te-iru"],
  rd04: ["pattern-te-iru"],
  rd05: ["pattern-te-shimau", "pattern-nara", "pattern-masenka"],
  rd06: ["pattern-koto-ni-suru", "pattern-to-iu", "pattern-te-kudasai"],
  rd07: ["pattern-you-to-omou", "pattern-te-iru"],
  rd08: ["pattern-to-conditional", "pattern-koto-ga-dekiru", "pattern-ku-naru"],
  rd09: ["pattern-ukemi", "pattern-te-kureru", "pattern-casual-shi", "pattern-kata"],
  rd10: ["pattern-o-suru", "pattern-yotei", "pattern-te-kudasai"],
  rd11: ["pattern-you-ni-naru", "pattern-koto-ni-suru", "pattern-tara", "pattern-te-iru"],
  rd12: ["pattern-no-ga-suki", "pattern-mae-ni", "pattern-te-miru", "pattern-yori"],
  rd13: ["pattern-kara-reason", "pattern-toki", "pattern-te-kudasai"],
  rd14: ["pattern-te-kureru"],
  rd15: ["pattern-kara-made", "pattern-toki", "pattern-te-kudasai"],
  rd16: ["pattern-o-suru", "pattern-kenjougo-verbs", "pattern-te-hoshii", "pattern-ni-iku"],
  rd17: ["pattern-sasete-itadaku", "pattern-kawari-ni", "pattern-te-kureru", "pattern-nara"],
  rd18: ["pattern-to-conditional", "pattern-made-ni", "pattern-te-kudasai"],
  rd19: ["pattern-tewa-ikenai", "pattern-te-kureru", "pattern-mae-ni", "pattern-koto-ga-dekiru"],
  rd20: ["pattern-you-to-suru", "pattern-noni", "pattern-adv-nakanaka", "pattern-te-miru"],
  rd21: ["pattern-made-ni", "pattern-kara-made", "pattern-yotei"],
  rd22: ["pattern-tari-tari", "pattern-te-shimau", "pattern-dake", "pattern-koto-ga-dekiru"],
  rd24: ["pattern-te-kudasai"],
  rd25: ["pattern-kamoshirenai", "pattern-naide-kudasai", "pattern-te-kudasai", "pattern-ku-naru"],
  rd26: ["pattern-o-suru", "pattern-te-iru"],
  rd27: ["pattern-casual-nai-invite", "pattern-casual-nda", "pattern-te-kureru", "pattern-tara"],
  rd28: ["pattern-te-morau", "pattern-o-suru", "pattern-te-iru"],
  rd29: ["pattern-sonkeigo-verbs", "pattern-to-omou", "pattern-te-iru"],
  rd30: ["pattern-you-ni-iu", "pattern-sonkeigo-verbs", "pattern-kenjougo-verbs", "pattern-o-suru"],
  rd31: ["pattern-wari-ni", "pattern-saichuu-ni", "pattern-nakereba-naranai", "pattern-koto-ni-suru"],
  rd32: ["pattern-koto-wa-nai", "pattern-adv-zenzen", "pattern-casual-teru", "pattern-casual-shi"],
  rd33: ["pattern-kenjougo-verbs", "pattern-o-ni-naru"],
  rd34: ["pattern-sasete-itadaku", "pattern-koto-ni-naru", "pattern-nakereba-naranai", "pattern-nakutemo-ii"],
  rd35: ["pattern-tai", "pattern-nara"],
  rd37: ["pattern-te-iru"],
  rd38: ["pattern-naide-kudasai", "pattern-kara-made", "pattern-te-kudasai"],
  rd39: ["pattern-conj-sorekara", "pattern-conj-jaa"],
  rd40: ["pattern-sase-rareru", "pattern-tokoro-datta", "pattern-tara-dou", "pattern-naito"],
  rd41: ["pattern-te-itadakemasenka", "pattern-temo-kamawanai", "pattern-sasete-itadaku"],
  rd42: ["pattern-to-conditional", "pattern-zutsu", "pattern-temo-kamawanai", "pattern-koto-ga-dekiru"],
  rd43: ["pattern-dasu", "pattern-tsuzukeru", "pattern-kakeru", "pattern-kiru"],
  rd44: ["pattern-kakeru", "pattern-kiru", "pattern-casual-chau", "pattern-te-miru"],
  rd45: ["pattern-baai-wa", "pattern-koto-ga-aru-sometimes", "pattern-wake-ni-wa-ikanai", "pattern-beki"],
  rd48: ["pattern-houdai", "pattern-tate", "pattern-gimi", "pattern-gachi"],
  rd49: ["pattern-ki-ga-suru", "pattern-ni-kurabete", "pattern-naku-naru", "pattern-tara-ii"],
  rd50: ["pattern-suru-shika-nai", "pattern-nakereba-naranai"],
  rd51: ["pattern-casual-tte", "pattern-koto-ni-suru"],
  rd52: ["pattern-to-itte-ita", "pattern-ni-suru-choice", "pattern-node", "pattern-nai-hou-ga-ii"],
  rd53: ["pattern-node", "pattern-ni-suru-choice"],
};

/** 이 문형이 쓰인 글 id (글 순서대로) — 문법 카드에서 읽기로 건너간다. */
export function passagesUsing(grammarId: string): string[] {
  return Object.keys(PASSAGE_GRAMMAR).filter((pid) => PASSAGE_GRAMMAR[pid].includes(grammarId));
}
