import { test, expect, type Page } from "@playwright/test";

// Prod builds: the SW answers /api/progress itself, so page.route mocks would never fire.
test.use({ serviceWorkers: "block", viewport: { width: 393, height: 852 } });

type Saved = Record<string, { box: number; nextDue: number; lastReviewed: number }>;
const T0 = new Date("2026-06-01T09:00:00Z").getTime();
const DAY = 86_400_000;

/** Answer the first vocab card correctly after `waitMs` of (fake) thinking. */
async function answerCorrect(page: Page, waitMs: number, hide = false) {
  let saved: Saved = {};
  await page.route("**/api/progress", (r) => {
    if (r.request().method() === "GET")
      return r.fulfill({ json: { schemaVersion: 7, learningStates: {}, heatmap: {}, currentStreak: 0 } });
    const body = r.request().postDataJSON();
    if (body?.learningStates) saved = body.learningStates;
    return r.fulfill({ json: { ok: true } });
  });
  await page.addInitScript(() => {
    let t = 42; // same card + same choice order on every load
    Math.random = () => {
      t = (t + 0x6d2b79f5) | 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  });
  const choices = page.locator("div.flex.flex-col.gap-2 > button");
  for (let i = 0; i < 4; i++) {
    saved = {};
    await page.clock.install({ time: T0 });
    await page.goto("/vocab");
    await page.evaluate(() => localStorage.clear());
    await page.goto("/vocab");
    await expect(choices).toHaveCount(4);
    await page.clock.fastForward(waitMs);
    if (hide) {
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", { value: true, configurable: true });
        document.dispatchEvent(new Event("visibilitychange"));
        Object.defineProperty(document, "hidden", { value: false, configurable: true });
      });
    }
    await choices.nth(i).click();
    if (await page.getByText("正解", { exact: true }).isVisible()) {
      await page.getByRole("button", { name: "다음 문제" }).click();
      await expect.poll(() => Object.keys(saved).length).toBeGreaterThan(0);
      return { state: Object.values(saved)[0] };
    }
  }
  throw new Error("no correct choice found");
}

test("빠른 정답은 승급한다 (box 1 → 2)", async ({ page }) => {
  const { state } = await answerCorrect(page, 2_000);
  expect(state.box).toBe(2);
});

test("느린 정답(12초)은 박스 유지, 내일 다시, 안내 한 줄", async ({ page }) => {
  const { state } = await answerCorrect(page, 12_000);
  expect(state.box).toBe(1);
  // 복습은 날짜 단위 — 내일 새벽 4시(브라우저와 같은 시간대)에 돌아온다
  const due = await page.evaluate((t) => {
    const d = new Date(t);
    return [d.getDate(), d.getHours(), d.getMinutes()];
  }, state.nextDue);
  const next = await page.evaluate((t) => new Date(t).getDate(), T0 + DAY);
  expect(due).toEqual([next, 4, 0]);
});

test("60초 넘게 걸리면 모름으로 보고 정상 승급", async ({ page }) => {
  const { state } = await answerCorrect(page, 90_000);
  expect(state.box).toBe(2);
});

test("질문 중 화면이 숨겨졌다 돌아오면 느려도 정상 승급", async ({ page }) => {
  const { state } = await answerCorrect(page, 12_000, true);
  expect(state.box).toBe(2);
});

test("느린 정답에도 안내 문구는 없고 레이아웃을 밀지 않는다", async ({ page }) => {
  // answerCorrect clicks 다음 at the end; re-run the slow path and inspect before it.
  await page.route("**/api/progress", (r) =>
    r.request().method() === "GET"
      ? r.fulfill({ json: { schemaVersion: 7, learningStates: {}, heatmap: {}, currentStreak: 0 } })
      : r.fulfill({ json: { ok: true } }),
  );
  await page.addInitScript(() => {
    let t = 42;
    Math.random = () => {
      t = (t + 0x6d2b79f5) | 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  });
  const choices = page.locator("div.flex.flex-col.gap-2 > button");
  for (let i = 0; i < 4; i++) {
    await page.clock.install({ time: T0 });
    await page.goto("/vocab");
    await page.evaluate(() => localStorage.clear());
    await page.goto("/vocab");
    await expect(choices).toHaveCount(4);
    // 폰트가 늦게 들어오면 문제 글자 높이가 몇 px 달라진다 — 답한 뒤의 밀림만 잰다
    await page.waitForFunction(() => document.fonts.status === "loaded");
    const firstTop = await choices.first().boundingBox();
    await page.clock.fastForward(12_000);
    await choices.nth(i).click();
    if (await page.getByText("正解", { exact: true }).isVisible()) {
      // 「느렸어요」 문구는 사용자 요청으로 뺐다 (기록은 그대로 — 위 테스트들이 박스로 확인)
      await expect(page.getByText(/느렸어요/)).toHaveCount(0);
      expect((await choices.first().boundingBox())!.y).toBe(firstTop!.y);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      return;
    }
  }
  throw new Error("no correct choice found");
});
