import { conjugate } from "./conjugation";
import type { AdjectiveForm, AdjGroup, ConjugationForm, VerbGroup } from "./types";

/**
 * 활용 퀴즈에서 틀렸을 때 보여 줄 「만드는 법」 한 줄. 정답만 보면 외울 게 하나 늘 뿐이지만
 * 규칙을 같이 보면 다음 동사에도 쓸 수 있다. 5단 て/た형은 어미별 음편 규칙 중
 * 이 동사에 해당하는 줄만 고른다.
 */
const GODAN: Record<Exclude<ConjugationForm, "te" | "ta">, string> = {
  masu: "어미를 い단으로 + ます",
  nai: "어미를 あ단으로 + ない (う는 わ로)",
  potential: "어미를 え단으로 + る",
  volitional: "어미를 お단으로 + う",
  imperative: "어미를 え단으로",
  causative: "어미를 あ단으로 + せる (う는 わ로)",
  passive: "어미를 あ단으로 + れる (う는 わ로)",
  conditional: "어미를 え단으로 + ば",
};

const ICHIDAN: Record<ConjugationForm, string> = {
  masu: "る를 떼고 + ます",
  te: "る를 떼고 + て",
  ta: "る를 떼고 + た",
  nai: "る를 떼고 + ない",
  potential: "る를 떼고 + られる (회화에선 れる도)",
  volitional: "る를 떼고 + よう",
  imperative: "る를 떼고 + ろ",
  causative: "る를 떼고 + させる",
  passive: "る를 떼고 + られる",
  conditional: "る를 떼고 + れば",
};

function godanOnbin(word: string, reading: string, form: "te" | "ta"): string {
  const t = form === "te";
  if (word.endsWith("行く")) return `行く만 예외 → ${t ? "行って" : "行った"}`;
  const last = reading.slice(-1);
  if ("うつる".includes(last)) return `う・つ・る → ${t ? "って" : "った"}`;
  if ("むぶぬ".includes(last)) return `む・ぶ・ぬ → ${t ? "んで" : "んだ"}`;
  if (last === "く") return `く → ${t ? "いて" : "いた"}`;
  if (last === "ぐ") return `ぐ → ${t ? "いで" : "いだ"}`;
  if (last === "す") return `す → ${t ? "して" : "した"}`;
  return "";
}

const I_E_ROW = "いきぎしじちぢにひびぴみりえけげせぜてでねへべぺめれ";
/** る 앞이 い단·え단 — 2그룹 동사의 생김새 */
export const looksIchidan = (reading: string) => reading.endsWith("る") && I_E_ROW.includes(reading.at(-2) ?? "");

export function verbRule(
  word: string,
  reading: string,
  group: Exclude<VerbGroup, "not_verb">,
  form: ConjugationForm,
  /** 예외 1그룹 표시를 붙일지 — 공부 표처럼 한 번만 따로 보여 줄 땐 false */
  exceptionNote = true,
): string {
  if (group === "ichidan") return ICHIDAN[form];
  if (group === "godan") {
    const rule = form === "te" || form === "ta" ? godanOnbin(word, reading, form) : GODAN[form];
    // 帰る·入る·走る — い·え단 + る라 2그룹처럼 생겼지만 1그룹 (かえます로 틀리기 쉬운 동사)
    return exceptionNote && looksIchidan(reading) ? `예외 1그룹 (2그룹처럼 생김) · ${rule}` : rule;
  }
  try {
    return `불규칙 — する → ${conjugate("する", "irregular", form)} · 来る → ${conjugate("くる", "irregular", form)}`;
  } catch {
    return "";
  }
}

const I_ADJ: Partial<Record<AdjectiveForm, string>> = {
  negative: "い → くない",
  past: "い → かった",
  past_negative: "い → くなかった",
  te: "い → くて",
  conditional: "い → ければ",
  polite_negative: "い → くないです (くありません)",
  i_adv: "い → く",
  sa_noun: "い → さ",
};

const NA_ADJ: Partial<Record<AdjectiveForm, string>> = {
  negative: "+ じゃない (ではない)",
  past: "+ だった",
  past_negative: "+ じゃなかった",
  te: "+ で",
  conditional: "+ なら",
  polite_negative: "+ じゃありません (じゃないです)",
  na_prenominal: "+ な + 명사",
  ni_adv: "+ に",
};

export function adjRule(word: string, group: Exclude<AdjGroup, "not_adj">, form: AdjectiveForm): string {
  const base = (group === "i_adj" ? I_ADJ : NA_ADJ)[form] ?? "";
  // いい는 よい로 활용한다 — 가장 자주 틀리는 예외.
  if (group === "i_adj" && word === "いい" && base) return `いい는 よい로 활용: ${base}`;
  return base;
}
