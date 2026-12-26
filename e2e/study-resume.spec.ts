import { expect, test } from "@playwright/test";

// Prod builds: the SW answers /api/progress itself, so page.route mocks would never fire.
test.use({ serviceWorkers: "block" });

// 기록을 서버에 남기지 않는다 — 남기면 다음 실행 때 카드가 이미 배운 상태다.
test.beforeEach(({ page }) =>
  page.route("**/api/progress", (r) =>
    r.request().method() === "GET" ? r.fulfill({ json: { schemaVersion: 7, learningStates: {}, heatmap: {}, currentStreak: 0 } }) : r.fulfill({ json: { ok: true } }),
  ),
);

for (const path of ["/kanji", "/grammar", "/conjugation"]) {
  test(`${path} 공부: 다시 들어오면 마지막으로 본 카드에서`, async ({ page }) => {
    await page.goto(`${path}?mode=study`);
    const pos = (n: number) => page.getByText(new RegExp(`^${n} / \\d+$`)).first();
    await expect(pos(1)).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(pos(3)).toBeVisible();
    const card = await page.locator("main section [lang=ja], main section .font-semibold").first().innerText();
    await page.goto("/");
    await page.goto(`${path}?mode=study`);
    await expect(pos(3)).toBeVisible();
    expect(await page.locator("main section [lang=ja], main section .font-semibold").first().innerText()).toBe(card);
    await page.getByRole("button", { name: "처음부터" }).click();
    await expect(pos(1)).toBeVisible();
  });
}

for (const path of ["/particle", "/grammar", "/conjugation", "/adjective"]) {
  test(`${path} 공부: 판정하면 기록되고 다음 카드로`, async ({ page }) => {
    await page.goto(`${path}?mode=study`);
    await expect(page.getByText(/^1 \/ \d+$/).first()).toBeVisible();
    await page.getByRole("button", { name: /알고있음/ }).click();
    await expect(page.getByText(/^2 \/ \d+$/).first()).toBeVisible();
    await page.getByRole("button", { name: "이전 카드" }).click();
    await expect(page.getByText("학습 중", { exact: true })).toBeVisible();
  });
}
