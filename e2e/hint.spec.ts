import { test, expect } from "@playwright/test";

// Prod builds: the SW answers /api/progress itself, so page.route mocks would never fire.
test.use({ serviceWorkers: "block" });

test("힌트: 단계별 공개, 쓰면 정답이어도 승급 없음", async ({ page }) => {
  const puts: string[] = [];
  await page.route("**/api/progress", (r) => {
    if (r.request().method() === "GET")
      return r.fulfill({ json: { schemaVersion: 6, learningStates: {}, heatmap: {}, currentStreak: 0 } });
    puts.push(r.request().postData() ?? "");
    return r.fulfill({ json: { ok: true } });
  });
  // Same card on both visits.
  await page.addInitScript(() => {
    // Deterministic but not constant (a constant breaks libs that retry until unique).
    let t = 42;
    Math.random = () => {
      t = (t + 0x6d2b79f5) | 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  });
  const input = page.getByRole("textbox", { name: "活用形 입력" });
  const hint = page.getByRole("button", { name: "힌트", exact: true });

  // Visit 1: miss on purpose to learn the answer.
  await page.goto("/conjugation");
  await expect(input).toBeFocused(); // autofocus runs after hydration
  await expect(async () => {
    await input.fill("");
    await input.pressSequentially("a");
    await expect(input).toHaveValue("あ", { timeout: 500 }); // romaji->kana means hydrated
  }).toPass();
  await input.press("Enter");
  const big = page.locator("div.text-\\[32px\\]");
  const shown = [
    (await big.first().textContent())!,
    // 정답 아래 줄들(뜻·가나 읽기 …) — 가나 줄이 뜻 줄 뒤로 옮겨져 형제 div를 모두 본다
    ...(await big.locator("xpath=following-sibling::div").allTextContents()).flatMap((t) => t.split(" · ")),
  ].map((x) => x.trim());
  const answer = shown.find((x) => /^[ぁ-ゟー]+$/.test(x))!; // the kana form the hint is built from
  expect(answer.length).toBeGreaterThan(1);

  // Visit 2: fresh state, same card.
  await page.evaluate(() => localStorage.clear());
  puts.length = 0;
  await page.goto("/conjugation");
  await expect(input).toBeFocused();
  // 활용 퀴즈는 글자 전에 「만드는 법」이 첫 단계다
  await hint.click();
  await expect(page.getByText("만드는 법 ·")).toBeVisible();
  await hint.click();
  const live = page.locator("[aria-live=polite]").filter({ hasText: "＿" });
  const chars = Array.from(answer);
  await expect(live).toHaveText(chars[0] + "＿".repeat(chars.length - 1));
  await expect(input).toBeFocused();
  await hint.click();
  await expect(hint).toBeDisabled();
  await expect(input).toBeFocused();

  await input.pressSequentially(answer);
  await input.press("Enter");
  await page.getByRole("button", { name: "다음 문제" }).click();
  // 첫 PUT은 빈 상태 동기화일 수 있다 — 이 카드의 기록(box)이 실린 저장까지 기다린다
  await expect.poll(() => puts.join("")).toContain('"box"');
  const body = puts.join("");
  expect(body).toContain('"box":1');
  expect(body).not.toContain('"box":2');
});

test("힌트: 4지선다에는 없다", async ({ page }) => {
  await page.route("**/api/progress", (r) =>
    r.request().method() === "GET"
      ? r.fulfill({ json: { schemaVersion: 6, learningStates: {}, heatmap: {}, currentStreak: 0 } })
      : r.fulfill({ json: { ok: true } }),
  );
  await page.goto("/vocab");
  await expect(page.getByRole("button").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "힌트", exact: true })).toHaveCount(0);
});
