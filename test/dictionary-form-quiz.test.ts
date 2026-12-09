import { describe, expect, it, beforeEach } from "vitest";
import { generateDictionaryFormQuiz } from "@/lib/data";
import { useCardsStore } from "@/lib/cards-store";
import type { VocabCard, VerbGroup } from "@/lib/types";

const v = (id: string, word: string, reading: string, verbGroup: VerbGroup): VocabCard => ({
  id, word, reading, verbGroup, meanings: [], koreanMeanings: [id], jlptLevel: 5,
});
const iku = v("iku", "行く", "いく", "godan");
const okonau = v("okonau", "行う", "おこなう", "godan");
const verbs = [
  iku, okonau,
  v("kaku", "書く", "かく", "godan"), v("kiku", "聞く", "きく", "godan"), v("aruku", "歩く", "あるく", "godan"),
  v("taberu", "食べる", "たべる", "ichidan"), v("miru", "見る", "みる", "ichidan"),
  v("neko", "猫", "ねこ", "not_verb"),
];

beforeEach(() => useCardsStore.setState({ vocab: verbs }));

describe("generateDictionaryFormQuiz", () => {
  it("shows a conjugated form and asks for the dictionary form among verbs only", () => {
    for (let seed = 0; seed < 40; seed++) {
      const q = generateDictionaryFormQuiz(verbs[2], seed)!;
      expect(q.choices).toHaveLength(4);
      expect(q.choices).toContain("書く");
      expect(q.choices).not.toContain("猫");
      expect(q.shown).not.toBe("書く");
    }
  });

  it("prefers same-ending verbs and never offers one that yields the same form (行く/行う → 行った)", () => {
    for (let seed = 0; seed < 40; seed++) {
      const q = generateDictionaryFormQuiz(iku, seed);
      if (!q) continue;
      if (q.form === "ta" || q.form === "te") expect(q.choices).not.toContain("行う");
      expect(q.choices.filter((c) => c.endsWith("く")).length).toBeGreaterThanOrEqual(3);
    }
  });

  it("null for non-verbs", () => {
    expect(generateDictionaryFormQuiz(verbs[7], 1)).toBeNull();
  });
});
