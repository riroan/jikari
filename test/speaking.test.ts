import { describe, expect, it } from "vitest";
import { judgeSpeech, similarity } from "@/lib/speaking";

const R = "おつかれさまでした";
const T = "お疲れ様でした。";

describe("judgeSpeech", () => {
  it("exact: kana, katakana, punctuation/spaces ignored", () => {
    expect(judgeSpeech(["おつかれさまでした"], R, T).tier).toBe("exact");
    expect(judgeSpeech(["オツカレ サマ デシタ。"], R, T).tier).toBe("exact");
  });
  it("exact: kanji transcript matches written text", () => {
    expect(judgeSpeech(["お疲れ様でした"], R, T).tier).toBe("exact");
  });
  it("any of the alternatives counts", () => {
    expect(judgeSpeech(["おはよう", "お疲れ様でした", "x"], R, T).tier).toBe("exact");
  });
  it("close: one char off in a long phrase", () => {
    const j = judgeSpeech(["おつかれさまでしだ"], R, T);
    expect(j.tier).toBe("close");
    expect(j.heard).toBe("おつかれさまでしだ");
    expect(j.diff.filter((d) => !d.ok).length).toBe(1);
  });
  it("miss: unrelated", () => {
    expect(judgeSpeech(["こんにちは"], R, T).tier).toBe("miss");
  });
  it("short phrases (<6 chars) are exact-or-miss", () => {
    expect(judgeSpeech(["こんばんは"], "こんにちは", "こんにちは").tier).toBe("miss");
    expect(judgeSpeech(["ありがと"], "ありがとう", "ありがとう").tier).toBe("miss");
    expect(judgeSpeech(["こんにちは"], "こんにちは", "こんにちは").tier).toBe("exact");
  });
  it("close needs len>=6 and edits <= max(1, floor(len*0.2))", () => {
    expect(judgeSpeech(["おやすみなさ"], "おやすみなさい", "おやすみなさい").tier).toBe("close"); // 7 chars, 1 edit
    expect(judgeSpeech(["おやすみな"], "おやすみなさい", "おやすみなさい").tier).toBe("miss"); // 2 edits
    expect(judgeSpeech(["おはようござます"], "おはようございます", "おはようございます").tier).toBe("close");
  });
  it("empty / blank alternatives are a miss with empty heard", () => {
    expect(judgeSpeech([], R, T)).toMatchObject({ tier: "miss", heard: "" });
    expect(judgeSpeech(["", " 。"], R, T).tier).toBe("miss");
  });
  it("kanji transcript is not compared as kana-only mismatch", () => {
    expect(similarity("お疲れ様でした", T)).toBe(1);
  });
});

describe("judgeSpeech — 섞어 쓴 표기", () => {
  it("인식 결과가 한자·가나를 섞어 써도 허용 표기면 exact", async () => {
    const { acceptableForms } = await import("@/lib/write-grade");
    const markup = "{駅|えき}に{行|い}きます。";
    expect(judgeSpeech(["えきに行きます"], "えきにいきます", "駅に行きます。").tier).not.toBe("exact");
    expect(judgeSpeech(["えきに行きます"], "えきにいきます", "駅に行きます。", acceptableForms(markup)).tier).toBe("exact");
  });
});
