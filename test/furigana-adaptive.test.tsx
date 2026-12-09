import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { FuriganaProvider, KeepReadings, RubyText } from "@/components/Furigana";
import type { KnownKanji } from "@/lib/furigana-known";

const known: KnownKanji = {
  known: new Set(["学", "生", "今", "日"]),
  readings: new Map([
    ["学", { on: ["がく"], kun: [] }],
    ["生", { on: ["せい"], kun: [] }],
    ["今", { on: ["こん"], kun: ["いま"] }],
    ["日", { on: ["にち"], kun: ["ひ"] }],
  ]),
};
const rts = (ui: React.ReactElement) => [...render(ui).container.querySelectorAll("rt")].map((r) => r.textContent);

describe("adaptive furigana", () => {
  it("drops readings explained by known kanji, keeps irregular and unknown ones", () => {
    expect(
      rts(
        <FuriganaProvider show known={known}>
          <RubyText text="{学生|がくせい}と{今日|きょう}と{先生|せんせい}" />
        </FuriganaProvider>,
      ),
    ).toEqual(["きょう", "せんせい"]);
  });

  it("KeepReadings and forceShow bring every reading back", () => {
    expect(
      rts(
        <FuriganaProvider show known={known}>
          <KeepReadings>
            <RubyText text="{学生|がくせい}" />
          </KeepReadings>
          <RubyText text="{学生|がくせい}" forceShow />
        </FuriganaProvider>,
      ),
    ).toEqual(["がくせい", "がくせい"]);
  });

  it("off (no known table) shows everything", () => {
    expect(rts(<FuriganaProvider show><RubyText text="{学生|がくせい}" /></FuriganaProvider>)).toEqual(["がくせい"]);
  });
});
