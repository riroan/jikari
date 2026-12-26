import { describe, expect, it } from "vitest";
import { authoredOrder, studySequence } from "@/lib/chapter-order";
import type { CardMode, ChapterMember } from "@/lib/types";

const m = (mode: CardMode, cardId: string): ChapterMember => ({ chapterId: "u", mode, cardId });

describe("단원 카드 순서", () => {
  it("설정에 적은 순서, 딸려 온 단어는 그 뒤에 자주 쓰는 순", () => {
    const rows = [m("vocab", "드묾"), m("vocab", "グラス(食器)"), m("vocab", "흔함"), m("vocab", "雨"), m("sentence", "s2"), m("sentence", "s1")];
    const out = authoredOrder(
      rows,
      [{ id: "u", match: { vocabWords: ["雨", "グラス"], sentenceIds: ["s1", "s2"] } }],
      (w) => (w === "흔함" ? 60 : 10),
    );
    expect(out.filter((x) => x.mode === "vocab").map((x) => x.cardId)).toEqual(["雨", "グラス(食器)", "흔함", "드묾"]);
    expect(out.filter((x) => x.mode === "sentence").map((x) => x.cardId)).toEqual(["s1", "s2"]);
  });

  it("공부: 단어 다섯마다 그 단어의 문장, 한자는 처음 나온 단어 뒤. 빠지는 카드가 없다", () => {
    const words = ["一", "雨雲", "三", "四", "五", "六"];
    const word = (w: string) => ({ member: m("vocab", w), card: { id: w, word: w, reading: "", verbGroup: "not_verb", adjGroup: "not_adj" } });
    const sen = (id: string, blank: string) => ({ member: m("sentence", id), card: { id, blank } });
    const all = [
      sen("s六", "六"), sen("s一", "一"), sen("s남음", "なし"),
      { member: m("kanji", "雨"), card: { kanji: "雨" } },
      { member: m("grammar", "g"), card: { id: "g" } },
      ...words.map(word),
      { member: m("expression", "e"), card: { id: "e" } },
    ];
    const out = studySequence(all as never[]) as typeof all;
    expect(out.map((x) => x.member.cardId)).toEqual(["g", "一", "雨雲", "雨", "三", "四", "五", "s一", "六", "s六", "s남음", "e"]);
    expect(out).toHaveLength(all.length);
  });
});
