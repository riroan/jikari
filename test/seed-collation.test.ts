import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * DB 정렬(utf8mb4_unicode_ci)은 탁점·반탁점, 작은 글자, 히라가나/가타카나 차이를 무시한다.
 * 그래서 ペット와 ベッド, まだ와 また는 기본 키로 같은 값이 되고, 시드 가져오기가
 * Duplicate entry로 멈춘다(배포의 시드 단계 실패). 이런 id는 「まだ(副詞)」처럼 구분해 둔다.
 */
const SMALL = "ぁぃぅぇぉっゃゅょゎゕゖ";
const LARGE = "あいうえおつやゆよわかけ";
function collationKey(id: string): string {
  return [...id.normalize("NFD").replace(/[゙゚]/g, "")]
    .map((ch) => {
      const c = ch.codePointAt(0)!;
      const hira = c >= 0x30a1 && c <= 0x30f6 ? String.fromCodePoint(c - 0x60) : ch; // カタカナ → ひらがな
      const i = SMALL.indexOf(hira);
      return i >= 0 ? LARGE[i] : hira;
    })
    .join("")
    .toLowerCase();
}

describe("seed ids under the DB collation", () => {
  const dir = path.join(process.cwd(), "data/seeds");
  const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
  // 테이블마다 따로 (같은 표 안에서만 기본 키가 부딪힌다)
  const tables = ["vocab-", "kanji-", "expressions", "grammar-"] as const;

  it.each(tables)("%s 시드 id끼리 DB 정렬로 겹치지 않는다", (prefix) => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const f of files.filter((x) => x.startsWith(prefix))) {
      for (const c of JSON.parse(readFileSync(path.join(dir, f), "utf8")) as { id: string }[]) {
        const k = collationKey(c.id);
        const prev = seen.get(k);
        if (prev !== undefined && prev !== c.id) clashes.push(`${prev} = ${c.id}`);
        else seen.set(k, c.id);
      }
    }
    expect(clashes, "id를 「まだ(副詞)」처럼 구분하세요").toEqual([]);
  });

  it("정규화가 실제로 겹치는 쌍을 잡는다", () => {
    expect(collationKey("ペット")).toBe(collationKey("ベッド"));
    expect(collationKey("まだ")).toBe(collationKey("また"));
    expect(collationKey("ペット(動物)")).not.toBe(collationKey("ベッド"));
  });
});
