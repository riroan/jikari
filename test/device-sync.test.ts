import { readdirSync, readFileSync, statSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { settleConfusion } from "@/lib/confusion";
import { LOCAL_ONLY, resendLog, SYNCED_VALUES, syncOnce } from "@/lib/device-sync";
import { loadMemos, setMemo } from "@/lib/memos";
import { loadMisses, recordMissAnswer, removeMiss } from "@/lib/misses";
import { loadScores, saveScore } from "@/lib/passage-list";
import { loadWeak, saveWeak } from "@/lib/reading";
import { appendReviewLog, loadReviewLog } from "@/lib/review-log";
import { loadStudyPos, saveStudyPos } from "@/lib/study-order";
import { incomingWins, isSyncRow, type SyncRow } from "@/lib/sync-merge";

/** lib/db/synced-items와 같은 규칙의 메모리 서버. */
function server() {
  let seq = 0;
  const db = new Map<string, { row: SyncRow; seq: number }>();
  const posts: SyncRow[][] = [];
  let during: (() => void) | null = null;
  const handler = async (_url: unknown, init?: RequestInit) => {
    const { since, rows } = JSON.parse(String(init!.body)) as { since: number; rows: SyncRow[] };
    expect(rows.every(isSyncRow)).toBe(true);
    posts.push(rows);
    during?.();
    during = null;
    if (since > seq) return Response.json({ seq, rows: [], reset: true });
    const mine = new Set<string>();
    const out = new Map<string, SyncRow>();
    let bumped = false;
    for (const r of rows) {
      const k = `${r[0]}\n${r[1]}`;
      const c = db.get(k);
      if (c && c.row[2] === r[2]) mine.add(k);
      else if (c && !incomingWins(r[0], { value: c.row[2], at: c.row[3] }, { value: r[2], at: r[3] })) out.set(k, c.row);
      else {
        if (!bumped) seq++;
        bumped = true;
        mine.add(k);
        db.set(k, { row: r, seq });
      }
    }
    for (const [k, v] of db) if (v.seq > since && !mine.has(k)) out.set(k, v.row);
    return Response.json({ seq, rows: [...out.values()] });
  };
  return { handler, posts, db, onNext: (f: () => void) => void (during = f), wipe: () => { db.clear(); seq = 0; } };
}

/** 기기 하나 = localStorage 한 벌 */
const disks: Record<string, Record<string, string>> = {};
let here = "";
function on(device: string) {
  if (here) disks[here] = { ...localStorage };
  localStorage.clear();
  for (const [k, v] of Object.entries(disks[device] ?? {})) localStorage.setItem(k, v);
  here = device;
}

let srv: ReturnType<typeof server>;
beforeEach(() => {
  localStorage.clear();
  for (const k of Object.keys(disks)) delete disks[k];
  here = "";
  srv = server();
  vi.stubGlobal("fetch", vi.fn(srv.handler));
  vi.useFakeTimers({ toFake: ["Date"], now: 1_800_000_000_000 });
});
const later = (ms = 1000) => vi.setSystemTime(Date.now() + ms);

describe("device-sync", () => {
  it("따로 쌓인 두 기기의 기록이 처음 맞출 때 모두 합쳐진다", async () => {
    on("컴");
    saveScore("a", 3);
    saveScore("b", 1);
    setMemo("vocab:1", "컴 메모");
    saveWeak(new Set(["s1"]));
    appendReviewLog({ k: "vocab:1", t: 100, ok: true, m: "c", b: 1 });
    await syncOnce();
    on("폰");
    saveScore("b", 2);
    saveScore("c", 0);
    setMemo("vocab:2", "폰 메모");
    recordMissAnswer("vocab", "9", false);
    saveWeak(new Set(["s2"]));
    appendReviewLog({ k: "vocab:2", t: 50, ok: false, m: "t", b: 2 });
    await syncOnce();
    const check = () => {
      expect(loadScores()).toEqual({ a: 3, b: 2, c: 0 });
      expect(loadMemos().map((m) => m.text).sort()).toEqual(["컴 메모", "폰 메모"]);
      expect(loadMisses().map((m) => m.key)).toEqual(["vocab:9"]);
      expect([...loadWeak()].sort()).toEqual(["s1", "s2"]);
      expect(loadReviewLog().map((e) => e.t)).toEqual([50, 100]);
    };
    check();
    on("컴");
    await syncOnce();
    check();
  });

  it("카드 위치·설정은 나중에 바뀐 쪽이 남고, 지운 것은 다른 기기에서도 지워진다", async () => {
    on("컴");
    saveStudyPos("vocab|all|5", "w10");
    localStorage.setItem("jikari-level", "5");
    setMemo("vocab:1", "메모");
    recordMissAnswer("vocab", "1", false);
    await syncOnce();
    on("폰");
    await syncOnce();
    expect(loadStudyPos()).toEqual({ "vocab|all|5": "w10" });
    expect(localStorage.getItem("jikari-level")).toBe("5");
    later();
    saveStudyPos("vocab|all|5", "w50");
    localStorage.setItem("jikari-level", "4");
    setMemo("vocab:1", "");
    removeMiss("vocab:1");
    await syncOnce();
    on("컴");
    const events: (string | null)[] = [];
    const listen = (e: StorageEvent) => events.push(e.key);
    window.addEventListener("storage", listen);
    await syncOnce();
    window.removeEventListener("storage", listen);
    expect(loadStudyPos()).toEqual({ "vocab|all|5": "w50" });
    expect(localStorage.getItem("jikari-level")).toBe("4");
    expect(loadMemos()).toEqual([]);
    expect(loadMisses()).toEqual([]);
    expect(events).toEqual(expect.arrayContaining(["jikari-study-pos", "jikari-level", "jikari-memos-v1"]));
  });

  it("오프라인에서 먼저 바꾼 값은 그 뒤 다른 기기가 바꾼 값을 덮지 않는다", async () => {
    on("컴");
    saveStudyPos("d", "1");
    await syncOnce();
    on("폰");
    await syncOnce();
    later();
    saveStudyPos("d", "폰-먼저");
    vi.mocked(fetch).mockRejectedValueOnce(new Error("offline"));
    await expect(syncOnce()).rejects.toThrow("offline");
    on("컴");
    later();
    saveStudyPos("d", "컴-나중");
    await syncOnce();
    on("폰");
    later(60_000);
    await syncOnce();
    expect(loadStudyPos()).toEqual({ d: "컴-나중" });
  });

  it("처음 맞추는 기기의 설정은 서버에 있는 값에 진다", async () => {
    on("컴");
    localStorage.setItem("jikari-level", "3");
    await syncOnce();
    on("폰");
    localStorage.setItem("jikari-level", "5");
    await syncOnce();
    expect(localStorage.getItem("jikari-level")).toBe("3");
  });

  it("바뀐 것이 없으면 아무것도 보내지 않고, 바뀐 항목만 보낸다", async () => {
    on("컴");
    saveScore("a", 3);
    settleConfusion("vocab:1", false, "오답");
    appendReviewLog({ k: "vocab:1", t: 100, ok: true, m: "c", b: 1 });
    await syncOnce();
    await syncOnce();
    expect(srv.posts.at(-1)).toEqual([]);
    on("폰");
    await syncOnce();
    await syncOnce();
    expect(srv.posts.at(-1)!.filter((r) => r[0] !== "log")).toEqual([]);
    later();
    saveScore("b", 1);
    await syncOnce();
    expect(srv.posts.at(-1)!.filter((r) => r[0] !== "log")).toEqual([["passages", "b", "1", Date.now()]]);
  });

  it("보내는 사이에 바뀐 값은 받은 값으로 덮이지 않고 다음에 나간다", async () => {
    on("컴");
    saveStudyPos("d", "1");
    await syncOnce();
    on("폰");
    await syncOnce();
    later();
    srv.onNext(() => {
      later(5);
      saveStudyPos("d", "방금");
    });
    saveStudyPos("d", "조금 전");
    await syncOnce();
    expect(loadStudyPos().d).toBe("방금");
    await syncOnce();
    expect(srv.db.get("pos\nd")!.row[2]).toBe('"방금"');
  });

  it("서버 DB가 새로 시작되면 기기에 있는 것을 다시 올린다", async () => {
    on("컴");
    saveScore("a", 2);
    appendReviewLog({ k: "vocab:1", t: 100, ok: true, m: "c", b: 1 });
    await syncOnce();
    srv.wipe();
    await syncOnce();
    expect(srv.db.get("passages\na")!.row[2]).toBe("2");
    expect([...srv.db.keys()].some((k) => k.startsWith("log\n"))).toBe(true);
    expect(loadScores()).toEqual({ a: 2 });
  });

  it("많으면 나눠 보내고, 기록을 되살리면 옛 답변도 다시 보낸다", async () => {
    on("컴");
    localStorage.setItem("jikari-review-log-v1", JSON.stringify(Array.from({ length: 4000 }, (_, i) => ({ k: `vocab:${i}`, t: i + 1, ok: true, m: "c", b: 1 }))));
    await syncOnce();
    expect(srv.posts.length).toBe(3);
    expect(srv.db.size).toBe(4000);
    resendLog();
    await syncOnce();
    expect(srv.posts.slice(3).flat().length).toBe(4000);
  });

  it("저장소 키는 모두 서버로 보내거나, 보내지 않는 이유가 적혀 있다", () => {
    const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? files(`${d}/${f}`) : [`${d}/${f}`]));
    const keys = new Set<string>();
    for (const f of ["app", "components", "lib"].flatMap(files).filter((x) => /\.tsx?$/.test(x)))
      for (const m of readFileSync(f, "utf8").matchAll(/["']((?:jikari-|jikari:)[a-z0-9:-]+)["']/g)) keys.add(m[1]);
    const known = new Set<string>([
      ...SYNCED_VALUES, ...LOCAL_ONLY,
      // 항목 단위로 맞추는 묶음
      "jikari-memos-v1", "jikari-misses-v1", "jikari-review-log-v1", "jikari-confusion-v1", "jikari-study-pos", "jikari:passages", "jikari:reading-weak",
      // 저장소 키가 아닌 것: 이벤트·DB 잠금·캐시 이름, 예전 저장소 이름
      "jikari-memos", "jikari-misses", "jikari:resync", "jikari:merged", "jikari:progress-put", "jikari:sync", "jikari-state", "jikari-meta", "jikari-static-", "jikari-rt-", "jikari-",
    ]);
    expect([...keys].filter((k) => !known.has(k))).toEqual([]);
  });
});
