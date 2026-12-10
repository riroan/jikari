import parts from "../data/kanji-parts.json";

/**
 * 한자 구성요소(부품). data/kanji-parts.json은 KanjiVG(CC BY-SA 3.0, Ulrich Apel)의
 * 구성 트리에서 상용한자의 한 단계 아래 부품만 뽑은 것이다 (語 → 言 + 吾).
 * 부품으로 나눠 배우는 쪽이 통째로 외우는 것보다 낫다는 연구가 있어 공부 카드에 보여 준다.
 */
const TABLE = parts as Record<string, string[]>;

export function partsOf(kanji: string): string[] {
  return TABLE[kanji] ?? [];
}

/** 부품이 몇 개의 상용한자에 쓰이는지 — 드문 부품을 공유할수록 의미 있는 묶음이다. */
const FREQ = (() => {
  const m = new Map<string, number>();
  for (const ps of Object.values(TABLE)) for (const p of new Set(ps)) m.set(p, (m.get(p) ?? 0) + 1);
  return m;
})();

/**
 * 같은 부품을 쓰는 다른 한자 (pool 안에서, 최대 limit자). 드문 부품을 공유할수록 먼저
 * (像이면 亻보다 象을 공유하는 한자). 부품 자체가 한자로 pool에 있으면 맨 앞 (像 → 象).
 */
export function sharingParts(kanji: string, pool: readonly string[], limit = 4): string[] {
  const mine = new Set(partsOf(kanji));
  if (mine.size === 0) return [];
  const weight = (p: string) => 1 / (FREQ.get(p) ?? 1);
  return pool
    .filter((k) => k !== kanji)
    .map((k) => {
      const shared = partsOf(k).filter((p) => mine.has(p));
      const self = mine.has(k) ? 10 : 0; // 부품이 곧 이 한자
      return { k, score: self + shared.reduce((sum, p) => sum + weight(p), 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.k);
}

/**
 * 한자 카드가 없는 부수의 한국식 이름 (자주 나오는 것만). 한자 카드가 있는 부품
 * (言·木·日 등)은 카드의 훈음을 쓰므로 여기에는 변형·부수 모양만 둔다.
 */
export const RADICAL_NAME_KO: Record<string, string> = {
  "氵": "삼수변",
  "亻": "사람인변",
  "扌": "재방변",
  "⻌": "책받침",
  "辶": "책받침",
  "艹": "초두머리",
  "宀": "갓머리",
  "忄": "심방변",
  "囗": "큰입구몸",
  "广": "엄호",
  "刂": "선칼도방",
  "⻖": "좌부변·우부방",
  "阝": "좌부변·우부방",
  "疒": "병질엄",
  "攴": "등글월문",
  "攵": "등글월문",
  "灬": "연화발",
  "礻": "보일시변",
  "衤": "옷의변",
  "冫": "이수변",
  "冖": "민갓머리",
  "亠": "돼지해머리",
  "丿": "삐침",
  "丶": "점",
  "彳": "두인변",
  "犭": "개사슴록변",
  "⺮": "대죽머리",
  "罒": "그물망머리",
  "饣": "밥식변",
  "飠": "밥식변",
  "钅": "쇠금변",
  "纟": "실사변",
  "尸": "주검시엄",
  "隹": "새추",
  "酉": "닭유",
  "戈": "창과",
  "頁": "머리혈",
};

/**
 * 소리 부품 계열 (형성자): 같은 부품을 쓰면서 음독까지 같은 한자. 晴 → せい: 青·清·精·静.
 * 부품을 알면 처음 보는 한자의 음을 짐작할 수 있다. 읽기별로 묶어 최대 limit자.
 */
export function soundSeries(
  card: { kanji: string; onReadings: string[] },
  byKanji: ReadonlyMap<string, { kanji: string; onReadings: string[] }>,
  pool: readonly string[],
  limit = 5,
): { reading: string; kanji: string[] }[] {
  // 흔한 부품(氵·木·日 같은 뜻 부수)은 소리를 나르지 않으니 뺀다 — 남는 게 소리 부품 후보.
  const phonetic = new Set(partsOf(card.kanji).filter((p) => (FREQ.get(p) ?? 0) <= PHONETIC_MAX && !(p in RADICAL_NAME_KO)));
  const ons = new Set(card.onReadings);
  if (phonetic.size === 0 || ons.size === 0) return [];
  const hits: { k: string; reading: string; self: boolean }[] = [];
  for (const k of pool) {
    if (k === card.kanji) continue;
    const other = byKanji.get(k);
    if (!other) continue;
    // 소리 부품 자체이거나 (晴 ← 青) 같은 소리 부품을 쓰는 한자 (晴 · 清)
    const self = phonetic.has(k);
    if (!self && !partsOf(k).some((p) => phonetic.has(p))) continue;
    const reading = other.onReadings.find((r) => ons.has(r));
    if (reading) hits.push({ k, reading, self });
  }
  hits.sort((a, b) => Number(b.self) - Number(a.self));
  const groups = new Map<string, string[]>();
  for (const h of hits.slice(0, limit)) groups.set(h.reading, [...(groups.get(h.reading) ?? []), h.k]);
  return [...groups].map(([reading, kanji]) => ({ reading, kanji }));
}

/** 이보다 많은 상용한자에 쓰이는 부품은 뜻 부수로 본다. */
const PHONETIC_MAX = 20;
