import { test, expect } from "@playwright/test";
import { passageById } from "../lib/passages";

// Prod builds: the SW answers /api/progress itself, so page.route mocks would never fire.
test.use({ serviceWorkers: "block" });

test("/passages: read, answer every question, and the score shows on the list", async ({ page }) => {
  await page.route("**/api/progress", (r) =>
    r.request().method() === "GET"
      ? r.fulfill({ json: { schemaVersion: 6, learningStates: {}, heatmap: {}, currentStreak: 0 } })
      : r.fulfill({ json: { ok: true } }),
  );
  const passage = passageById.get("rd01")!;
  await page.goto("/passages");
  await page.getByRole("link", { name: new RegExp(passage.title) }).click();
  await expect(page.getByRole("region", { name: "본문" })).toBeVisible();

  for (const q of passage.questions) {
    await expect(page.getByText(q.q)).toBeVisible();
    await page.getByRole("button", { name: q.a, exact: true }).click();
    // 답하면 근거 문장이 보인다
    await expect(page.getByText("근거")).toBeVisible();
    await page.getByRole("button", { name: /다음/ }).first().click();
  }
  const n = passage.questions.length;
  await expect(page.getByText(`${n}문제 중 ${n}개 맞혔어요.`)).toBeVisible();
  await page.getByRole("button", { name: "해석 보기" }).click();
  await expect(page.getByText(passage.lines[0][1])).toBeVisible();

  await page.getByRole("link", { name: "← 목록" }).click();
  await expect(page.getByRole("link", { name: new RegExp(passage.title) })).toContainText(`${n}/${n}`);
});
