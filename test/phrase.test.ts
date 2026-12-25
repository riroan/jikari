import { describe, expect, it } from "vitest";
import { isPhrase } from "@/lib/phrase";

describe("연어·관용구 카드", () => {
  it.each(["薬を飲む", "気が合う", "耳が痛い", "気になる", "けりがつく", "シャワーを浴びる", "猫の手も借りたい"])("%s", (w) =>
    expect(isPhrase(w)).toBe(true));
  it.each(["飲む", "立ち上がる", "召し上がる", "ありがたい", "騒がしい", "おにぎり", "つながる", "近づける", "見つける"])("%s 는 아니다", (w) =>
    expect(isPhrase(w)).toBe(false));
});
