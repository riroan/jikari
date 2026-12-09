/**
 * 상용한자 획순: KanjiVG (© Ulrich Apel, CC BY-SA 3.0)의 획 경로를 data/kanji-strokes/에
 * 코드포인트 % 32로 나눠 두고, 필요할 때 그 조각만 불러온다(조각당 gzip ~17KB, 빌드 해시 청크라
 * 서비스 워커가 캐시한다). 생성: KanjiVG main/*.svg에서 상용한자만, 좌표는 소수 1자리.
 */
type Shard = Record<string, string[]>;

const SHARDS: ReadonlyArray<() => Promise<{ default: Shard }>> = [
  () => import("@/data/kanji-strokes/00.json"),
  () => import("@/data/kanji-strokes/01.json"),
  () => import("@/data/kanji-strokes/02.json"),
  () => import("@/data/kanji-strokes/03.json"),
  () => import("@/data/kanji-strokes/04.json"),
  () => import("@/data/kanji-strokes/05.json"),
  () => import("@/data/kanji-strokes/06.json"),
  () => import("@/data/kanji-strokes/07.json"),
  () => import("@/data/kanji-strokes/08.json"),
  () => import("@/data/kanji-strokes/09.json"),
  () => import("@/data/kanji-strokes/10.json"),
  () => import("@/data/kanji-strokes/11.json"),
  () => import("@/data/kanji-strokes/12.json"),
  () => import("@/data/kanji-strokes/13.json"),
  () => import("@/data/kanji-strokes/14.json"),
  () => import("@/data/kanji-strokes/15.json"),
  () => import("@/data/kanji-strokes/16.json"),
  () => import("@/data/kanji-strokes/17.json"),
  () => import("@/data/kanji-strokes/18.json"),
  () => import("@/data/kanji-strokes/19.json"),
  () => import("@/data/kanji-strokes/20.json"),
  () => import("@/data/kanji-strokes/21.json"),
  () => import("@/data/kanji-strokes/22.json"),
  () => import("@/data/kanji-strokes/23.json"),
  () => import("@/data/kanji-strokes/24.json"),
  () => import("@/data/kanji-strokes/25.json"),
  () => import("@/data/kanji-strokes/26.json"),
  () => import("@/data/kanji-strokes/27.json"),
  () => import("@/data/kanji-strokes/28.json"),
  () => import("@/data/kanji-strokes/29.json"),
  () => import("@/data/kanji-strokes/30.json"),
  () => import("@/data/kanji-strokes/31.json"),
];

export const STROKE_SHARDS = SHARDS.length;

export function shardOf(kanji: string): number {
  return (kanji.codePointAt(0) ?? 0) % SHARDS.length;
}

const cache = new Map<number, Promise<Shard>>();

/** 한자의 획 경로(109×109 좌표, 쓰는 순서). 없으면 null. */
export async function loadStrokes(kanji: string): Promise<string[] | null> {
  const i = shardOf(kanji);
  let p = cache.get(i);
  if (!p) {
    p = SHARDS[i]().then((m) => m.default);
    cache.set(i, p);
    p.catch(() => cache.delete(i)); // 오프라인 등으로 실패하면 다음에 다시
  }
  try {
    return (await p)[kanji] ?? null;
  } catch {
    return null;
  }
}

/** 경로의 시작점(M x,y) — 획 번호를 붙일 자리. */
export function strokeStart(d: string): [number, number] | null {
  const m = /^M\s*(-?[\d.]+)[ ,]?(-?[\d.]+)/.exec(d);
  return m ? [Number(m[1]), Number(m[2])] : null;
}
