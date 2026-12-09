import { describe, expect, it } from "vitest";
import { particleFrame, transitivity } from "@/lib/verb-pairs";
import type { VocabCard } from "@/lib/types";

const v = (word: string) => ({ id: word, word }) as unknown as VocabCard;

describe("transitivity", () => {
  it("knows which member of a pair takes を", () => {
    expect(transitivity(v("開ける"), v("開く"))).toBe("vt");
    expect(transitivity(v("開く"), v("開ける"))).toBe("vi");
    // 꼴로는 못 가린다: 焼ける는 자동사
    expect(particleFrame(v("焼ける"), v("焼く"))).toBe("〜が");
    expect(particleFrame(v("焼く"), v("焼ける"))).toBe("〜を");
  });
  it("is null for pairs where both take を", () => {
    expect(transitivity(v("預かる"), v("預ける"))).toBeNull();
    expect(transitivity(v("見る"), v("見せる"))).toBeNull();
  });
});
