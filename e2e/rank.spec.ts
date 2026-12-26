import { expect, test, type Page } from "@playwright/test";

/** 답 하나를 고르고, 맞았는지와 관계없이 다음으로 넘긴다. */
async function answerOne(page: Page) {
  await page.keyboard.press("1");
  await page.waitForTimeout(400);
  await page.keyboard.press("Enter");
}

test.beforeEach(async ({ page }) => {
  // 진행 저장은 이 테스트 안에서만
  await page.route("**/api/progress", (r) =>
    r.request().method() === "GET" ? r.continue() : r.fulfill({ status: 200, json: { ok: true, version: 1 } }),
  );
});

test("랭크전은 레이팅을 움직이고 난이도 칩이 없다", async ({ page }) => {
  await page.goto("/rank");
  await page.getByRole("link", { name: /^한자 랭크전/ }).click();
  await expect(page).toHaveURL(/\/kanji\?mode=rank/);
  await expect(page.getByRole("group", { name: /난이도/ })).toHaveCount(0);
  const rating = page.getByTestId("rank-rating");
  const before = await rating.innerText();
  await expect(async () => {
    await answerOne(page);
    expect(await rating.innerText()).not.toBe(before);
  }).toPass({ timeout: 15_000 });
});

test("연습은 고른 난이도를 기억하고 랭크 줄이 없다", async ({ page }) => {
  await page.goto("/kanji");
  const n3 = page.getByRole("button", { name: /^N3/ });
  await n3.click();
  await expect(n3).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("rank-rating")).toHaveCount(0);
  await page.goto("/vocab?mode=study");
  await expect(page.getByRole("button", { name: /^N3/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "전체", exact: true }).click();
  await expect(page.getByRole("button", { name: "전체", exact: true })).toHaveAttribute("aria-pressed", "true");
});
