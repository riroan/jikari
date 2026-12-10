import { describe, expect, it } from "vitest";
import { adjRule, verbRule } from "@/lib/conjugation-rule";
import { ALL_CONJUGATION_FORMS } from "@/lib/types";

describe("conjugation rules", () => {
  it("picks the onbin line for the godan verb's ending", () => {
    expect(verbRule("読む", "よむ", "godan", "te")).toBe("む・ぶ・ぬ → んで");
    expect(verbRule("書く", "かく", "godan", "ta")).toBe("く → いた");
    expect(verbRule("行く", "いく", "godan", "te")).toContain("行って");
    expect(verbRule("待つ", "まつ", "godan", "te")).toBe("う・つ・る → って");
  });

  it("has a rule for every form and group", () => {
    for (const f of ALL_CONJUGATION_FORMS) {
      expect(verbRule("食べる", "たべる", "ichidan", f)).not.toBe("");
      expect(verbRule("買う", "かう", "godan", f)).not.toBe("");
      expect(verbRule("する", "する", "irregular", f)).toContain("来る");
    }
  });

  it("adjective rules, with いい called out", () => {
    expect(adjRule("高い", "i_adj", "past")).toBe("い → かった");
    expect(adjRule("静か", "na_adj", "te")).toBe("+ で");
    expect(adjRule("いい", "i_adj", "negative")).toContain("よい");
  });
});

describe("exception godan verbs", () => {
  it("flags る verbs that look ichidan but are godan", () => {
    expect(verbRule("帰る", "かえる", "godan", "masu")).toBe("예외 1그룹 (2그룹처럼 생김) · 어미를 い단으로 + ます");
    expect(verbRule("走る", "はしる", "godan", "te")).toMatch(/^예외 1그룹/);
    expect(verbRule("取る", "とる", "godan", "masu")).toBe("어미를 い단으로 + ます");
    expect(verbRule("食べる", "たべる", "ichidan", "masu")).toBe("る를 떼고 + ます");
  });
});
