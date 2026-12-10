import type { GrammarCard, GrammarPatternCard } from "./types";

/** 선지·문형 비교용 정규화: [[ ]] 강조, 괄호 설명, 앞의 〜/～, 공백 제거. */
function normalize(s: string): string {
  return s
    .replace(/\[\[|\]\]/g, "")
    .replace(/\s*[(（][^)）]*[)）]/g, "") // 「〜から (이유)」·「〜そう(모양)」의 괄호 설명
    .trim()
    .replace(/^[〜～]/, ""); // 「〜やすい / 〜にくい」를 나누면 앞에 공백이 남는다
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
  // 핵심만 쓴 선지도 찾는다 (はず → 〜はずだ, ため → 〜ために, なかなか → なかなか〜ない).
  // 원래 키를 다 넣은 뒤라 다른 문형의 키를 덮지 않는다.
  for (const [key, c] of [...index]) {
    // に는 떼지 않는다 — まで(조사)·よう·それ가 〜までに·〜ように·それに로 잘못 간다. ために만 예외
    const cores = [key === "ために" ? "ため" : key.replace(/だ$/, ""), key.includes("〜") ? key.split("〜")[0] : ""];
    for (const core of cores) {
      const min = core === cores[1] ? 3 : 2;
      if (core !== key && core.length >= min && !index.has(core)) index.set(core, c);
    }
  }
  return index;
}

const I_TO_U: Record<string, string> = {
  い: "う", き: "く", ぎ: "ぐ", し: "す", ち: "つ", に: "ぬ", び: "ぶ", み: "む", り: "る",
};
/** 5단 ます형 어간 → ない형 어간 (なり → なら, 行き → 行か). */
const I_TO_A: Record<string, string> = {
  い: "わ", き: "か", ぎ: "が", し: "さ", ち: "た", に: "な", び: "ば", み: "ま", り: "ら",
};

/**
 * 선지를 문형 이름과 비교할 수 있게 보통체 끝으로 되돌린 후보들.
 * 行ったことがあります → 行ったことがある, 会ってはいけません → 会ってはいけない, 行きたいです → 行きたい
 */
export function plainEndings(choice: string): string[] {
  const out = [choice];
  const add = (s: string) => out.includes(s) || out.push(s);
  if (choice.endsWith("です")) {
    add(choice.slice(0, -2));
    add(`${choice.slice(0, -2)}だ`); // 高いそうです → 高いそうだ
  }
  // 보통체 단정 (つもりだ → つもり, 辞めたばかりだ → 辞めたばかり)
  if (choice.endsWith("だ")) add(choice.slice(0, -1));
  if (choice.endsWith("でした")) add(`${choice.slice(0, -3)}だった`);
  // 보통체 단정 과거 (ようだった → ようだ)
  if (choice.endsWith("だった")) {
    add(`${choice.slice(0, -3)}だ`);
    add(choice.slice(0, -3));
  }
  if (choice.endsWith("くありません")) add(`${choice.slice(0, -6)}い`);
  if (choice.endsWith("くないです")) add(`${choice.slice(0, -5)}い`);
  // て형으로 이어진 끝 (しまって → しまう, 読んで → 読む)
  const te = choice.match(/^(.*)(って|んで|いて|いで|して)$/);
  if (te) {
    const [, head, end] = te;
    const back: Record<string, string[]> = { って: ["う", "つ", "る"], んで: ["む", "ぶ", "ぬ"], いて: ["く"], いで: ["ぐ"], して: ["す", "する"] };
    for (const e of back[end]) add(head + e);
  }
  // 2단 て형 (すぎて → すぎる, みて → みる)
  if (choice.endsWith("て")) add(`${choice.slice(0, -1)}る`);
  // 보통체 과거 (おいた → おく, しまった → しまう, 忘れすぎた → 忘れすぎる).
  // 2단 과거(〜た → 〜る)는 따로 — 한 regex로 하면 おいた가 おい+た로만 잘린다
  if (choice.endsWith("た")) add(`${choice.slice(0, -1)}る`);
  const ta = choice.match(/^(.*?)(った|んだ|いた|いだ|した)$/);
  if (ta) {
    const [, head, end] = ta;
    const back: Record<string, string[]> = { った: ["う", "つ", "る"], んだ: ["む", "ぶ", "ぬ"], いた: ["く"], いだ: ["ぐ"], した: ["す", "する"] };
    for (const e of back[end]) add(head + e);
  }
  // 의지형 (しまおう → しまう, おこう → おく, 見よう → 見る)
  const vol = choice.match(/^(.*)([おこごそとのぼもろ])う$/);
  if (vol) add(vol[1] + ({ お: "う", こ: "く", ご: "ぐ", そ: "す", と: "つ", の: "ぬ", ぼ: "ぶ", も: "む", ろ: "る" } as Record<string, string>)[vol[2]]);
  if (choice.endsWith("よう")) add(`${choice.slice(0, -2)}る`);
  const m = choice.match(/^(.*)(ませんでした|ません|ました|ましょう|ます)$/);
  if (m) {
    const [, stem, end] = m;
    if (end === "ません") {
      add(`${stem}ない`);
      // 5단 부정 (なりません → ならない: 〜なければならない)
      const last = stem.slice(-1);
      if (I_TO_A[last]) add(`${stem.slice(0, -1)}${I_TO_A[last]}ない`);
    }
    if (end === "ません" || end === "ませんでした" || end === "ましょう") {
      // 부정·권유도 같은 문형이라 긍정 사전형으로도 찾는다 (できません → できる)
      const last = stem.slice(-1);
      if (I_TO_U[last]) add(stem.slice(0, -1) + I_TO_U[last]);
      add(`${stem}る`);
    }
    if (end === "ませんでした") add(`${stem}なかった`);
    if (end === "ましょう") add(`${stem}よう`);
    if (end === "ます" || end === "ました") {
      const last = stem.slice(-1);
      if (I_TO_U[last]) add(stem.slice(0, -1) + I_TO_U[last]);
      if (last === "し") add(`${stem.slice(0, -1)}する`);
      add(`${stem}る`); // 一段 (食べ → 食べる)
    }
  }
  return out;
}

/**
 * 선지가 어느 문형인지. 정확히 같은 이름이 먼저, 없으면 보통체로 되돌린 선지의
 * 끝과 가장 길게 겹치는 문형 이름 (撮ってはいけない → 〜てはいけない). 두 글자 미만 이름은 끝 맞춤에 쓰지 않는다.
 */
export function lookupPattern(
  index: ReadonlyMap<string, GrammarPatternCard>,
  choice: string,
): GrammarPatternCard | undefined {
  const exact = index.get(normalize(choice));
  if (exact) return exact;
  let best: { key: string; card: GrammarPatternCard } | undefined;
  for (const cand of plainEndings(normalize(choice)))
    for (const [key, card] of index) {
      if (key.length < 2) continue;
      // 음편으로 탁음이 되는 て·た (飲んで·飲んだ)도 같은 문형
      const voiced = key.replace(/^て/, "で").replace(/^た/, "だ");
      const tail = cand.endsWith(key) ? key : voiced !== key && cand.endsWith(voiced) ? voiced : null;
      if (!tail) continue;
      // 남는 앞부분이 한 글자 가나뿐이면 다른 말이다 (みたい ≠ 〜たい, いでいる ≠ 〜ている).
      // する의 어간 し는 예외 (しながら, してはいけない)
      const head = cand.slice(0, -tail.length);
      let hit = head === "" || head === "し" || head.length >= 2 || /\p{Script=Han}/u.test(head);
      // 명사 + の (のために → 〜ために)
      if (!hit && head === "の" && key.startsWith("ため")) hit = true;
      // 전문 そうだ는 보통형 뒤 (降るそうだ), 어간 뒤면 모양 そう (辛そうだ, 降りそうだ)
      if (hit && key === "そうだ" && head && !/[うくぐすつぬぶむるいただ]$/.test(head)) hit = false;
      // 住みたい·飲みたくない는 〜たい (어간 + たい). 〜みたい(같다)는 みたく로 활용하지 않고, 한자 한 글자 어간 뒤에도 오지 않는다
      if (hit && key === "みたい" && (/みたく|みたかっ/.test(choice) || /^\p{Script=Han}$/u.test(head))) hit = false;
      if (hit && (!best || key.length > best.key.length)) best = { key, card };
    }
  return best?.card;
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

/**
 * 끝 맞춤으로 못 찾은 선지의 핵심이 들어 있는 문형들 (ばかり → 〜たばかり · 〜てばかりいる).
 * 두 개까지만 — 더 많으면(こと → 〜ことができる·〜ことにする…) 설명이 되지 않는다.
 */
export function patternsContaining(
  index: ReadonlyMap<string, GrammarPatternCard>,
  choice: string,
): GrammarPatternCard[] {
  const found = new Map<string, GrammarPatternCard>();
  for (const cand of plainEndings(normalize(choice))) {
    if (cand.length < 2) continue;
    for (const [key, card] of index) if (key !== cand && key.includes(cand)) found.set(card.id, card);
  }
  return found.size <= 2 ? [...found.values()] : [];
}

/**
 * 풀이(meaningKo)가 「」로 짚어 주는 다른 문형 카드 (〜てよかった 풀이의 「〜ばよかった」).
 * 공부 카드의 "같이 보기" — 데이터에 이미 적힌 대조를 카드로 잇는다. 최대 3장, 자기 자신 제외.
 */
export function relatedPatterns(all: readonly GrammarCard[], card: GrammarPatternCard): GrammarPatternCard[] {
  const index = patternIndexFor(all);
  const out: GrammarPatternCard[] = [];
  for (const [, q] of card.meaningKo.matchAll(/「([^」]+)」/g)) {
    const key = q.replace(/^〜/, "");
    // 〜가 붙은 인용만 문형이다 (「読んでいる」 같은 예시 낱말은 건너뛴다)
    if (!q.startsWith("〜") && !index.has(normalize(key))) continue;
    // 활용된 인용(「〜てみたい」의 たい)까지 잡으면 쓰임 예시가 대조처럼 보인다 — 원형 그대로만
    const hit = plainEndings(normalize(key)).map((k) => index.get(k)).find(Boolean);
    // 접속사·부사 카드(では·でも)는 「では」→「じゃ」 같은 글자 설명에 걸리기 쉽다 — 〜 문형만
    if (hit && hit.pattern.startsWith("〜") && hit.id !== card.id && !out.includes(hit)) out.push(hit);
    if (out.length === 3) break;
  }
  return out;
}
