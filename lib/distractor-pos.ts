/**
 * 빈칸 선지의 품사 맞추기 — 시드 가져오기(scripts/add-sentence.ts)와 시드 테스트가 함께 쓴다.
 * 동사 사전형이 「〜です」 앞 형용사 자리에 섞이면 뜻을 몰라도 형태만 보고 지워진다 —
 * 그런 선지는 3지선다가 아니라 1지선다다.
 */
export type Pos = "v" | "adj" | "na" | "n";

/** 단어 카드의 활용 그룹 → 품사 버킷. */
export function posFromGroups(verbGroup?: string | null, adjGroup?: string | null): Pos {
  if (verbGroup && verbGroup !== "not_verb") return "v";
  if (adjGroup === "i_adj") return "adj";
  if (adjGroup === "na_adj") return "na";
  return "n";
}

/**
 * 단어 DB(known)를 먼저 쓴다. 어미 규칙만으로는 嫌い(な형용사)가 い형용사로, 好き가 명사로 잡힌다.
 */
export function posOf(word: string, known: ReadonlyMap<string, Pos>): Pos {
  const fromDb = known.get(word);
  if (fromDb) return fromDb;
  if (/い$/.test(word)) return "adj";
  if (/[うくぐすつぬぶむる]$/.test(word)) return "v";
  return "n";
}

/**
 * 같은 자리에 들어가 모양으로 지워지지 않는가.
 * - な형용사 어간은 명사처럼도(心配の·心配する) 형용사처럼도(〜です) 쓰여 명사·い형용사 양쪽과 맞는다.
 * - 단어 DB에 없어 어미로 짐작한 품사는 믿기 어렵다(助け合い·疑い가 い형용사로 잡힌다) — 동사인지만 본다.
 */
export function samePlace(a: string, bRaw: string, known: ReadonlyMap<string, Pos>): boolean {
  const b = bRaw.replace(/\{([^|}]+)\|[^}]*\}/g, "$1"); // 선지는 후리가나를 달고 올 수 있다
  const pa = posOf(a, known);
  const pb = posOf(b, known);
  if (!known.has(a) || !known.has(b)) return (pa === "v") === (pb === "v");
  if (pa === pb) return true;
  return (pa === "na" || pb === "na") && pa !== "v" && pb !== "v";
}
