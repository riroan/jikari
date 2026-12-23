import { describe, expect, test } from "vitest";
import { sinoKoreanHint } from "@/lib/sino-korean";

describe("sinoKoreanHint", () => {
  test.each([
    ["학", ["がく"], "ㄱ"], // 学
    ["일", ["にち", "じつ"], "ㄹ"], // 日
    ["생", ["せい", "しょう"], "ㅇ"], // 生
    ["급", ["きゅう"], "ㅂ"], // 急
    ["산", ["さん"], "ㄴ"], // 山
    ["삼", ["さん"], "ㅁ"], // 三
  ] as const)("%s %j → 받침 %s", (sound, on, batchim) => {
    expect(sinoKoreanHint([sound], on)?.batchim).toBe(batchim);
  });

  test("받침 없는 음은 힌트가 없다 (화 → か)", () => {
    expect(sinoKoreanHint(["화"], ["か"])).toBeNull();
  });

  test("규칙에 안 맞으면 힌트가 없다 (ㄱ인데 음독이 く·き로 안 끝남)", () => {
    expect(sinoKoreanHint(["각"], ["かん"])).toBeNull();
  });

  test("한 글자 음독은 받침의 흔적으로 치지 않는다", () => {
    expect(sinoKoreanHint(["목"], ["き"])).toBeNull();
  });

  test("여러 음 중 맞는 쌍을 고른다", () => {
    expect(sinoKoreanHint(["악", "락"], ["らく"])).toMatchObject({ sound: "악", reading: "らく", batchim: "ㄱ" });
  });

  test("한글이 아니거나 비어 있으면 null", () => {
    expect(sinoKoreanHint([], ["がく"])).toBeNull();
    expect(sinoKoreanHint(["a"], ["がく"])).toBeNull();
  });
});

describe("koreanReadingOfWord", () => {
  test("한자로만 된 단어는 각 글자의 한국 음을 잇고, 아니면 null", async () => {
    const { koreanReadingOfWord } = await import("@/lib/sino-korean");
    const m = new Map([
      ["学", { koreanSound: ["학"] }],
      ["生", { koreanSound: ["생"] }],
      ["時", { koreanSound: ["시"] }],
    ]);
    expect(koreanReadingOfWord("学生", m)).toBe("학생");
    expect(koreanReadingOfWord("時間", m)).toBeNull(); // 間 카드 없음
    expect(koreanReadingOfWord("学ぶ", m)).toBeNull(); // 가나 섞임
    expect(koreanReadingOfWord("学", m)).toBeNull(); // 한 글자는 한자 카드가 이미 보여 줌
  });
});

describe("applyDueum", () => {
  test.each([
    [["리", "용"], "이용"], // 利用
    [["련", "습"], "연습"], // 練習
    [["녀", "성"], "여성"], // 女性
    [["로", "인"], "노인"], // 老人
    [["래", "월"], "내월"], // 来月
    [["미", "래"], "미래"], // 未来 — 첫 글자만
    [["비", "률"], "비율"], // 比率
    [["확", "률"], "확률"], // 確率
    [["내", "용"], "내용"], // ㄴ은 ㅣ·이중모음 앞에서만
  ] as const)("%j → %s", async (sounds, out) => {
    const { applyDueum } = await import("@/lib/sino-korean");
    expect(applyDueum(sounds)).toBe(out);
  });
});
