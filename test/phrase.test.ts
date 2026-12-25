import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isPhrase, phraseInSentence } from "@/lib/phrase";
import type { VocabCard } from "@/lib/types";

describe("연어·관용구 카드", () => {
  it.each(["薬を飲む", "気が合う", "耳が痛い", "気になる", "けりがつく", "シャワーを浴びる", "猫の手も借りたい"])("%s", (w) =>
    expect(isPhrase(w)).toBe(true));
  it.each(["飲む", "立ち上がる", "召し上がる", "ありがたい", "騒がしい", "おにぎり", "つながる", "近づける", "見つける"])("%s 는 아니다", (w) =>
    expect(isPhrase(w)).toBe(false));
});

describe("문장에 든 연어·관용구", () => {
  const vocab = readdirSync("data/seeds")
    .filter((f) => f.startsWith("vocab-"))
    .flatMap((f) => JSON.parse(readFileSync(`data/seeds/${f}`, "utf8")) as VocabCard[]);
  const find = (s: string, b: string) => phraseInSentence(s, b, vocab)?.word ?? null;
  it.each([
    ["運動のあとで、シャワーを＿＿＿。", "浴びました", "シャワーを浴びる"],
    ["＿＿＿を引いたので、学校を休みました。", "風邪", "風邪を引く"],
    ["友達＿＿＿会います。", "に", "友達に会う"],
    ["暑くて、＿＿＿をたくさんかいた。", "汗", "汗をかく"],
    ["食事の後で、歯を＿＿＿ましょう。", "磨き", "歯を磨く"],
    ["時々＿＿＿を抜かないと、疲れてしまうよ。", "息", "息を抜く"],
  ])("%s (%s) → %s", (s, b, w) => expect(find(s, b)).toBe(w));
  it.each([
    ["船に酔って、＿＿＿がします。", "吐き気"],
    ["大きい音で音楽を聞くと、＿＿＿が痛くなります。", "耳"],
    ["薬を飲んで、＿＿＿寝た。", "早く"],
  ])("%s (%s) → 없음", (s, b) => expect(find(s, b)).toBeNull());
});
