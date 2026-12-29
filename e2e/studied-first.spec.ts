import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "block" });

for (const path of ["/vocab", "/conjugation", "/grammar"]) {
  test(`${path}: 공부한 카드가 연습 퀴즈에 먼저 나온다`, async ({ page }) => {
    // 서버 대신 이 테스트 안에서만 기억한다
    let saved: unknown = { schemaVersion: 7, learningStates: {}, heatmap: {}, currentStreak: 0 };
    await page.route("**/api/progress", (r) => {
      if (r.request().method() === "GET") return r.fulfill({ json: saved });
      saved = r.request().postDataJSON();
      return r.fulfill({ json: { ok: true } });
    });
    await page.goto(`${path}?mode=study`);
    for (let n = 1; n <= 3; n++) {
      await expect(page.getByText(new RegExp(`^${n} / \\d+$`)).first()).toBeVisible();
      await page.getByRole("button", { name: /알고있음/ }).click();
    }
    await expect(page.getByText(/^4 \/ \d+$/).first()).toBeVisible();
    const studied = await page.evaluate(() =>
      (JSON.parse(localStorage.getItem("jikari-review-log-v1") ?? "[]") as { k: string }[]).map((e) => e.k.split(":").slice(1)),
    );
    expect(studied).toHaveLength(3);
    await page.goto(`${path}?mode=quiz`);
    const asked = () =>
      page.evaluate(() => (JSON.parse(localStorage.getItem("jikari-review-log-v1") ?? "[]") as { k: string }[]).slice(3).map((e) => e.k.split(":").slice(1)));
    // 답을 고르고 넘기며 세 문제 (넘어갈 때 기록된다)
    await expect(async () => {
      await page.keyboard.press("1");
      await page.keyboard.press("Enter");
      expect((await asked()).length).toBeGreaterThanOrEqual(3);
    }).toPass({ timeout: 20_000, intervals: [400] });
    const card = (k: string[]) => (path === "/grammar" ? k[1] : k[0]);
    expect((await asked()).slice(0, 3).map(card).sort()).toEqual(studied.map(card).sort());
  });
}
