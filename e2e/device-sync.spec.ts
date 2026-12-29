import { expect, test, type Browser, type Page } from "@playwright/test";

/*
 * 기기 두 대(브라우저 컨텍스트 둘)와 실제 /api/sync. 다른 테스트는 끄고 도는 동기화를 여기서만 켠다.
 * 개발 DB에 남은 값과 섞이지 않게 항목 이름은 매번 새로 짓는다.
 */
const tag = `e2e${Date.now()}`;
async function device(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] }, serviceWorkers: "block" });
  return ctx.newPage();
}
const get = (p: Page, key: string) => p.evaluate((k) => localStorage.getItem(k) ?? "", key);

/** 저장소를 화면이 쓰듯 바꾸고, 앱을 떠났다 돌아온 것처럼 맞춘다. */
async function change(p: Page, key: string, edit: (old: never, tag: string) => unknown) {
  const done = p.waitForResponse((r) => r.url().endsWith("/api/sync") && r.ok());
  await p.evaluate(
    ([k, fn, t]) => {
      const next = (0, eval)(`(${fn})`)(JSON.parse(localStorage.getItem(k) ?? "null"), t);
      localStorage.setItem(k, JSON.stringify(next));
      document.dispatchEvent(new Event("visibilitychange"));
    },
    [key, edit.toString(), tag] as const,
  );
  await done;
}

test("한 기기의 진도·위치·메모가 다른 기기에 나오고, 지운 메모는 되살아나지 않는다", async ({ browser }) => {
  const pc = await device(browser);
  await pc.goto("/passages");
  await expect(pc.getByRole("heading", { level: 1 })).toBeVisible();
  await change(pc, "jikari:passages", (old: Record<string, number> | null, t) => ({ ...old, [t]: 2 }));
  await change(pc, "jikari-study-pos", (old: Record<string, string> | null, t) => ({ ...old, [t]: "w1" }));
  await change(pc, "jikari-memos-v1", (old: unknown[] | null, t) => [{ key: `vocab:${t}`, text: "컴에서 쓴 메모", at: Date.now() }, ...(old ?? [])]);

  const phone = await device(browser);
  await phone.goto("/passages");
  await expect.poll(() => get(phone, "jikari:passages")).toContain(`"${tag}":2`);
  expect(await get(phone, "jikari-study-pos")).toContain(`"${tag}":"w1"`);
  expect(await get(phone, "jikari-memos-v1")).toContain(`vocab:${tag}`);

  await change(phone, "jikari-study-pos", (old: Record<string, string>, t) => ({ ...old, [t]: "w9" }));
  await change(phone, "jikari-memos-v1", (old: { key: string }[], t) => old.filter((m) => m.key !== `vocab:${t}`));
  // 컴으로 돌아오면(새로고침 없이) 받아 온다
  await pc.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect.poll(() => get(pc, "jikari-study-pos")).toContain(`"${tag}":"w9"`);
  expect(await get(pc, "jikari-memos-v1")).not.toContain(`vocab:${tag}`);
  await pc.context().close();
  await phone.context().close();
});

test("서버에 못 닿아도 앱은 열리고 기기에 있는 값으로 돈다", async ({ browser }) => {
  const p = await device(browser);
  await p.route("**/api/sync", (r) => r.fulfill({ status: 503, body: "{}" }));
  await p.goto("/passages");
  await expect(p.getByRole("heading", { level: 1 })).toBeVisible();
  await p.context().close();
});

test("공부 화면: 컴에서 넘긴 카드에서 폰이 이어지고, 폰에서 더 본 만큼 컴이 따라온다", async ({ browser }) => {
  const at = (p: Page, n: number) => expect(p.getByText(new RegExp(`^${n} / \\d+$`)).first()).toBeVisible();
  const open = async () => {
    const p = await device(browser);
    // 복습 기록은 다른 테스트처럼 가짜로 — 여기서 보는 건 위치뿐
    await p.route("**/api/progress", (r) =>
      r.fulfill({ json: r.request().method() === "GET" ? { schemaVersion: 7, learningStates: {}, heatmap: {}, currentStreak: 0 } : { ok: true } }),
    );
    await p.goto("/particle?mode=study");
    return p;
  };
  const sent = (p: Page) =>
    p.waitForResponse((r) => r.url().endsWith("/api/sync") && r.ok() && (r.request().postData() ?? "").includes('"pos"'));
  const pc = await open();
  // 지난 실행의 위치가 남아 있으면 처음으로
  await expect(pc.getByText(/^\d+ \/ \d+$/).first()).toBeVisible();
  const restart = pc.getByRole("button", { name: "처음부터" });
  if (await restart.isVisible()) await restart.click();
  await at(pc, 1);
  let push = sent(pc);
  await pc.keyboard.press("ArrowRight");
  await pc.keyboard.press("ArrowRight");
  await at(pc, 3);
  await push;

  const phone = await open();
  await at(phone, 3);
  push = sent(phone);
  await phone.keyboard.press("ArrowRight");
  await at(phone, 4);
  await push;
  await pc.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await at(pc, 4);
  await pc.context().close();
  await phone.context().close();
});
