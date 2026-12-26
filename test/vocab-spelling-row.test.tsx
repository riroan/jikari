import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { VocabBack } from "@/components/VocabStudyBody";
import type { VocabCard } from "@/lib/types";

afterEach(cleanup);
const v = (word: string): VocabCard =>
  ({ id: word, word, reading: word, meanings: [], koreanMeanings: ["뜻"], jlptLevel: 4, verbGroup: "not_verb", adjGroup: "not_adj" }) as VocabCard;

it("가나 단어 뒷면에 한자 표기를 보여 준다 — 표기가 없으면 줄도 없다", () => {
  render(<VocabBack card={v("におい")} />);
  const row = screen.getByText("한자로").parentElement!;
  expect(row.textContent).toContain("匂");
  expect(row.querySelector("rt")?.textContent).toBe("にお");
  cleanup();
  render(<VocabBack card={v("ところ")} />);
  expect(screen.queryByText("한자로")).toBeNull();
});
