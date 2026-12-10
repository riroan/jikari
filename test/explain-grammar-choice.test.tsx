import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { explainGrammarChoice, explainParticleChoice } from "@/components/explain-grammar-choice";
import type { GrammarCard, VocabCard } from "@/lib/types";

const pattern = (id: string, p: string, meaningKo: string): GrammarCard => ({
  id, type: "pattern", pattern: p, meaningKo, koreanStructure: "", examples: [], quizzes: [], jlptLevel: 5,
});

describe("explainGrammarChoice", () => {
  const all = [pattern("a", "〜てもいい", "허가"), pattern("b", "〜てはいけない", "금지")];
  it("names the other pattern a conjugated choice belongs to", () => {
    const { container } = render(<>{explainGrammarChoice(all, all[0], "撮ってはいけません")}</>);
    expect(container.textContent).toBe("〜てはいけない · 금지");
  });
  it("reads through furigana markup, as the quiz passes choices", () => {
    const { container } = render(<>{explainGrammarChoice(all, all[0], "{撮|と}ってはいけない")}</>);
    expect(container.textContent).toBe("〜てはいけない · 금지");
  });
  it("says nothing when the choice is the card's own pattern or unknown", () => {
    expect(explainGrammarChoice(all, all[1], "撮ってはいけない")).toBeNull();
    expect(explainGrammarChoice(all, all[0], "食べながら")).toBeNull();
  });
  it("falls back to the particle when the choice is not a pattern", () => {
    const { container } = render(<>{explainGrammarChoice(all, all[0], "ので")}</>);
    expect(container.textContent).toMatch(/^ので ~\(이\)라서/);
  });
  it("lists at most two patterns that contain a bare core", () => {
    const set = [
      pattern("x", "〜たばかり", "막 ~함"), pattern("y", "〜てばかりいる", "~만 함"),
      pattern("c1", "〜ことができる", "가능"), pattern("c2", "〜ことにする", "결정"), pattern("c3", "〜ことになる", "결과"),
    ];
    const { container } = render(<>{explainGrammarChoice(set, set[2], "ばかりです")}</>);
    expect(container.textContent).toBe("〜たばかり · 막 ~함 / 〜てばかりいる · ~만 함");
    // 세 문형에 걸치는 ことです는 목록 대신 조각 풀이 (충고의 ことだ)
    expect(render(<>{explainGrammarChoice(set, set[0], "ことです")}</>).container.textContent).toBe("〜ことです · ~해야 합니다 (충고)");
  });
  it("falls back to the word card for a plain word choice", () => {
    const v = (word: string, reading: string, ko: string, extra = {}) =>
      ({ id: word, word, reading, meanings: [], koreanMeanings: [ko], jlptLevel: 5, ...extra }) as VocabCard;
    // 실제 데이터처럼 명사도 verbGroup·adjGroup이 채워져 있다
    const noun = { verbGroup: "not_verb", adjGroup: "not_adj" };
    const vocab = [
      v("少し", "すこし", "조금", noun),
      v("安い", "やすい", "싸다", { verbGroup: "not_verb", adjGroup: "i_adj" }),
      v("もう", "もう", "벌써", noun),
      v("場合", "ばあい", "경우", noun),
      v("後", "あと", "뒤", noun),
    ];
    const tail = render(<>{explainGrammarChoice(all, all[0], "場合です", vocab)}</>);
    expect(tail.container.textContent).toBe("場合ばあい · 경우");
    const short = render(<>{explainGrammarChoice(all, all[0], "あと", vocab)}</>);
    expect(short.container.textContent).toBe("後あと · 뒤");
    const { container } = render(<>{explainGrammarChoice(all, all[0], "すこし", vocab)}</>);
    expect(container.textContent).toBe("少しすこし · 조금");
    expect(explainGrammarChoice(all, all[0], "やすい", vocab)).toBeNull();
    // 카드 자기 문형과 같은 말이어도 단어 카드가 있으면 뜻을 보인다
    const mou = [pattern("m", "もう", "이미")];
    const own = render(<>{explainGrammarChoice(mou, mou[0], "もう", vocab)}</>);
    expect(own.container.textContent).toBe("もう · 벌써");
  });
  it("names the base word and form of another conjugation of the same verb", () => {
    const kaeru = { id: "帰る", word: "帰る", reading: "かえる", meanings: [], koreanMeanings: ["돌아가다"], jlptLevel: 5, verbGroup: "godan", adjGroup: "not_adj" } as VocabCard;
    const { container } = render(<>{explainGrammarChoice(all, all[0], "{帰|かえ}った", [kaeru], "{帰|かえ}ろう")}</>);
    expect(container.textContent).toBe("帰るかえる · 돌아가다 · 과거형");
  });
  it("explains a particle swapped in front of the same ending", () => {
    const { container } = render(<>{explainGrammarChoice(all, all[0], "を{言|い}いました", [], "と{言|い}いました")}</>);
    expect(container.textContent).toMatch(/^を /);
    expect(explainGrammarChoice(all, all[0], "ばかりです", [], "と言います")).toBeNull();
    expect(explainGrammarChoice(all, all[0], "やっと", [], "ずっと")).toBeNull();
  });
  it("explains a particle choice", () => {
    const { container } = render(<>{explainParticleChoice("を")}</>);
    expect(container.textContent).toMatch(/^を /);
  });
});

describe("explainGrammarChoice — polite endings", () => {
  it("labels a polite ending no pattern covers", () => {
    const own = pattern("own", "〜てしまう", "");
    const { container } = render(<>{explainGrammarChoice([own], own, "{来|き}ませんでした")}</>);
    expect(container.textContent).toContain("〜ませんでした");
    expect(container.textContent).toContain("정중 과거 부정");
  });
});

describe("explainGrammarChoice — same card", () => {
  it("explains another form of the quiz's own pattern with the card's note", () => {
    const own = pattern("tg", "〜たがる", "제3자의 바람. 「〜たい」는 나");
    const { container } = render(<>{explainGrammarChoice([own], own, "たがって", [], "たい")}</>);
    expect(container.textContent).toContain("〜たがる · 제3자의 바람");
  });

  it("explains the other half of a paired pattern card with the card's contrast", () => {
    const own = pattern("yn", "〜やすい / 〜にくい", "やすい(쉽다)·にくい(어렵다)");
    const { container } = render(<>{explainGrammarChoice([own], own, "やすい", [], "にくい")}</>);
    expect(container.textContent).toContain("〜やすい / 〜にくい");
  });
});
