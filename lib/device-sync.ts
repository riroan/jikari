/**
 * 기기 저장소(localStorage)에 있는 기록·설정을 서버와 맞춘다 — 짧은 글 진도, 공부하던 카드 위치, 메모, 오답 노트,
 * 답변 기록, 헷갈린 선지, 오늘의 한 판, 화면 설정.
 *
 * 화면은 계속 localStorage를 읽고 쓴다. 여기서는 그 값을 항목(카드 하나·글 하나·설정 하나)으로 쪼개
 * 마지막으로 서버와 맞춘 모습(shadow, 항목마다 해시)과 견줘 바뀐 것만 보내고, 다른 기기에서 바뀐 것을 받아 적는다.
 * 그래서 두 기기에서 서로 다른 메모를 써도 둘 다 남고, 같은 항목이면 나중에 바뀐 쪽이 남는다 (lib/sync-merge).
 */
import { CONFUSION_KEY } from "./confusion";
import { MEMOS_KEY, normalizeMemos } from "./memos";
import { MISSES_KEY, normalizeMisses } from "./misses";
import { PASSAGES_KEY } from "./passage-list";
import { READING_WEAK_KEY } from "./reading";
import { backoffMs } from "./retry";
import { normalizeReviewLog, REVIEW_LOG_KEY } from "./review-log";
import { STUDY_POS_KEY } from "./study-order";
import { LOG_STORE, MAX_ITEM, MAX_ROWS, MAX_VALUE, PASSAGE_STORE, type SyncReply, type SyncRow } from "./sync-merge";
import { onSyncedWrite } from "./synced-storage";

/** 값 하나가 통째로 한 항목인 것들. 새 설정을 만들면 여기나 LOCAL_ONLY에 넣는다 (test/device-sync가 확인). */
export const SYNCED_VALUES = [
  "jikari-auto-next", "jikari-build-hard", "jikari-build-split", "jikari-build-style",
  "jikari-chapter-level", "jikari-chapter-sort", "jikari-dict-source", "jikari-furigana-adaptive",
  "jikari-last-backup-ms", "jikari-last-visit", "jikari-level", "jikari-relearn", "jikari-respace-undo-v1",
  "jikari-review-kanji", "jikari-run-length", "jikari-search-recent", "jikari-sentence-audio-first",
  "jikari-speech-speed", "jikari-strokes-open",
  "jikari-study-autoplay", "jikari-study-hide", "jikari-today-v1", "jikari:passage-mode",
] as const;

const META_KEY = "jikari-sync-v1";
/**
 * 서버로 보내지 않는 것: 서버 설정의 사본(테마), 동기화 자체의 장부와 대기열, 이 브라우저의 캐시 스위치,
 * 그리고 집 주소·알레르기 — 앱에 로그인이 없어 서버에 두면 주소를 아는 누구나 읽을 수 있다.
 */
export const LOCAL_ONLY = [
  "jikari-show-address", "jikari-show-allergy",
  "jikari-theme", "jikari-nosw", "jikari-pending-v1", "jikari-pending-rejected-v1", META_KEY,
] as const;

type Items = Map<string, { v: string; at?: number }>;

interface Store {
  name: string;
  /** 읽는 localStorage 키 (항목 이름 → 키). 한 키에 여러 항목이 든 묶음은 늘 같은 키 */
  read: () => Items;
  /** 합친 항목을 적고, 실제로 바뀐 localStorage 키를 돌려준다 */
  write: (items: Items) => string[];
}

const parse = (raw: string | null): unknown => {
  try {
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
};
function put(key: string, value: string): string[] {
  if (localStorage.getItem(key) === value) return [];
  localStorage.setItem(key, value);
  return [key];
}

function listStore<T>(name: string, key: string, normalize: (raw: unknown) => T[], itemOf: (x: T) => string, atOf: (x: T) => number): Store {
  return {
    name,
    read: () => new Map(normalize(parse(localStorage.getItem(key))).map((x) => [itemOf(x), { v: JSON.stringify(x), at: atOf(x) }])),
    write: (items) => put(key, JSON.stringify(normalize([...items.values()].map((x) => parse(x.v))))),
  };
}
function recordStore(name: string, key: string, ok: (v: unknown) => boolean): Store {
  return {
    name,
    read: () => {
      const raw = parse(localStorage.getItem(key));
      const rec = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
      return new Map(Object.entries(rec).filter(([, v]) => ok(v)).map(([k, v]) => [k, { v: JSON.stringify(v) }]));
    },
    write: (items) =>
      put(key, JSON.stringify(Object.fromEntries([...items].map(([k, x]) => [k, parse(x.v)] as const).filter(([, v]) => ok(v))))),
  };
}

const STORES: Store[] = [
  listStore("memos", MEMOS_KEY, normalizeMemos, (m) => m.key, (m) => m.at),
  listStore("misses", MISSES_KEY, normalizeMisses, (m) => m.key, (m) => m.last),
  // 항목 이름이 시각으로 시작한다 — 서버가 이름순으로 오래된 것을 지운다
  listStore(LOG_STORE, REVIEW_LOG_KEY, (raw) => normalizeReviewLog(Array.isArray(raw) ? [...raw].sort((a, b) => (a?.t ?? 0) - (b?.t ?? 0)) : raw), (e) => `${e.t}:${e.k}`, (e) => e.t),
  recordStore(PASSAGE_STORE, PASSAGES_KEY, (v) => typeof v === "number"),
  recordStore("pos", STUDY_POS_KEY, (v) => typeof v === "string"),
  recordStore("confusion", CONFUSION_KEY, (v) => !!v && typeof v === "object"),
  {
    name: "weak",
    read: () => {
      const raw = parse(localStorage.getItem(READING_WEAK_KEY));
      return new Map((Array.isArray(raw) ? raw : []).filter((x): x is string => typeof x === "string").map((x) => [x, { v: "1" }]));
    },
    write: (items) => put(READING_WEAK_KEY, JSON.stringify([...items.keys()])),
  },
  {
    name: "value",
    read: () =>
      new Map(SYNCED_VALUES.flatMap((k) => {
        const v = localStorage.getItem(k);
        return v === null ? [] : [[k, { v }] as const];
      })),
    write: (items) =>
      SYNCED_VALUES.flatMap((k) => {
        const x = items.get(k);
        if (x) return put(k, x.v);
        if (localStorage.getItem(k) === null) return [];
        localStorage.removeItem(k);
        return [k];
      }),
  },
];

interface Meta {
  v: 1;
  /** 어디까지 받았나 (서버 seq). 0 = 아직 한 번도 못 맞춤 */
  since: number;
  /** 묶음 → 항목 → 마지막으로 서버와 맞춘 값의 해시 */
  shadow: Record<string, Record<string, string>>;
  /** 아직 못 보낸 변경: 바뀐 값의 해시(지웠으면 null)와 바뀐 시각 */
  dirty: Record<string, Record<string, { h: string | null; at: number }>>;
  /** 답변 기록은 쌓이기만 하므로 해시 대신 어디까지 보냈는지만 적는다 */
  logUpTo: number;
}
const freshMeta = (): Meta => ({ v: 1, since: 0, shadow: {}, dirty: {}, logUpTo: 0 });
function loadMeta(): Meta {
  const m = parse(localStorage.getItem(META_KEY)) as Meta | null;
  return m?.v === 1 && m.shadow && m.dirty ? m : freshMeta();
}
const saveMeta = (m: Meta) => localStorage.setItem(META_KEY, JSON.stringify(m));

/** cyrb53 — 바뀌었는지만 본다 */
function hash(s: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

const readAll = () => new Map(STORES.map((s) => [s.name, s.read()]));
type All = ReturnType<typeof readAll>;
const sendable = (item: string, v: string) => item.length > 0 && item.length <= MAX_ITEM && v.length <= MAX_VALUE;

/** 지금 값과 shadow를 견줘 dirty를 고친다. */
function collect(meta: Meta, all: All, now: number): void {
  for (const [name, items] of all) {
    if (name === LOG_STORE) continue;
    const shadow = (meta.shadow[name] ??= {});
    const dirty = (meta.dirty[name] ??= {});
    for (const [item, x] of items) {
      const h = hash(x.v);
      if (shadow[item] === h) delete dirty[item];
      else if (dirty[item]?.h !== h && sendable(item, x.v))
        // 처음 맞추는 기기의 옛 값은 언제 바뀐 것인지 모른다 — 서버에 이미 있으면 서버 것이 남게 가장 오래된 것으로 친다
        dirty[item] = { h, at: meta.since === 0 ? (x.at ?? 1) : now };
    }
    for (const item of new Set([...Object.keys(shadow), ...Object.keys(dirty)])) {
      if (items.has(item)) continue;
      if (shadow[item] === undefined) delete dirty[item];
      else if (dirty[item]?.h !== null) dirty[item] = { h: null, at: now };
    }
  }
}

function outgoing(meta: Meta, all: All): { rows: SyncRow[]; more: boolean } {
  const rows: SyncRow[] = [];
  let size = 0;
  const add = (r: SyncRow) => {
    if (rows.length >= MAX_ROWS || size > MAX_VALUE) return false;
    rows.push(r);
    size += r[1].length + (r[2]?.length ?? 0);
    return true;
  };
  for (const [name, dirty] of Object.entries(meta.dirty))
    for (const [item, d] of Object.entries(dirty))
      if (!add([name, item, d.h === null ? null : all.get(name)!.get(item)!.v, d.at])) return { rows, more: true };
  // 오래된 것부터라 logUpTo를 보낸 데까지 올리면 된다
  for (const [item, x] of all.get(LOG_STORE)!)
    if (x.at! > meta.logUpTo && !add([LOG_STORE, item, x.v, x.at!])) return { rows, more: true };
  return { rows, more: false };
}

function absorb(sent: readonly SyncRow[], reply: SyncReply, now: number): void {
  const meta = loadMeta();
  for (const [name, item, v, at] of sent) {
    if (name === LOG_STORE) {
      meta.logUpTo = Math.max(meta.logUpTo, at);
      continue;
    }
    const h = v === null ? null : hash(v);
    const shadow = (meta.shadow[name] ??= {});
    if (h === null) delete shadow[item];
    else shadow[item] = h;
    if (meta.dirty[name]?.[item]?.h === h) delete meta.dirty[name][item];
  }
  const all = readAll();
  if (meta.since === 0) meta.since = reply.seq; // 이제부터의 변경은 방금 바뀐 것
  collect(meta, all, now); // 보내는 사이에 바뀐 항목은 받은 값으로 덮지 않는다

  const changed: string[] = [];
  for (const s of STORES) {
    const rows = reply.rows.filter((r) => r[0] === s.name && !meta.dirty[s.name]?.[r[1]]);
    if (rows.length === 0) continue;
    const items = all.get(s.name)!;
    for (const [, item, v, at] of rows) {
      if (v === null) items.delete(item);
      else items.set(item, { v, at });
    }
    changed.push(...s.write(items)); // 용량이 모자라 throw하면 since가 그대로라 다음에 다시 받는다
    if (s.name === LOG_STORE) continue;
    // 정리(개수 상한·형식) 뒤 실제로 남은 모습으로 적어야 다음에 "바뀌었다"고 되보내지 않는다
    const kept = s.read();
    const shadow = (meta.shadow[s.name] ??= {});
    for (const [, item] of rows) {
      const x = kept.get(item);
      if (x) shadow[item] = hash(x.v);
      else delete shadow[item];
    }
  }
  meta.since = reply.seq;
  saveMeta(meta);
  // 구독 중인 화면(useLocalPref·메모·오답 노트·글 목록)이 새 값을 읽게
  for (const key of changed) window.dispatchEvent(new StorageEvent("storage", { key, newValue: localStorage.getItem(key) }));
}

/** 한 번 맞춘다: 바뀐 것을 보내고 못 받은 것을 받는다. 실패하면 throw. */
export async function syncOnce(): Promise<void> {
  let resets = 0;
  for (;;) {
    const meta = loadMeta();
    const all = readAll();
    collect(meta, all, Date.now());
    saveMeta(meta);
    const { rows, more } = outgoing(meta, all);
    const body = JSON.stringify({ since: meta.since, rows });
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      cache: "no-store",
      // 앱을 닫는 순간에 보낸 것도 끝까지 가게 (브라우저 상한 64KB, 글자당 최대 3바이트)
      keepalive: body.length < 20_000,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const reply = (await res.json()) as SyncReply;
    if (reply.reset) {
      if (resets++ > 0) throw new Error("sync reset loop");
      saveMeta(freshMeta());
      continue;
    }
    absorb(rows, reply, Date.now());
    if (!more) return;
  }
}

/** 백업에서 되살린 답변 기록은 이미 보낸 때보다 오래됐을 수 있으니 처음부터 다시 보낸다. */
export function resendLog(): void {
  try {
    saveMeta({ ...loadMeta(), logUpTo: 0 });
  } catch {
    // 저장이 막힌 환경
  }
}

let running: Promise<void> | null = null;
let again = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let failures = 0;

function schedule(ms: number): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void run(), ms);
}

function run(): Promise<void> {
  if (timer) clearTimeout(timer);
  timer = null;
  if (running) {
    again = true;
    return running;
  }
  running = syncOnce()
    .then(
      () => void (failures = 0),
      (e) => {
        console.warn("[device-sync] 나중에 다시:", e);
        again = false;
        schedule(backoffMs(++failures));
      },
    )
    .finally(() => {
      running = null;
      if (again) {
        again = false;
        schedule(0);
      }
    });
  return running;
}

/** 시작할 때 서버를 기다리는 최대 시간 — 넘으면 기기에 있는 값으로 먼저 연다. */
const FIRST_WAIT_MS = 2500;
let started: Promise<void> | null = null;

/** 동기화를 켠다. 첫 맞추기가 끝나거나 FIRST_WAIT_MS가 지나면 resolve. */
export function startDeviceSync(): Promise<void> {
  if (started) return started;
  // e2e가 서로의 기록을 섞지 않게 끄는 스위치 (playwright.config의 쿠키)
  if (/(^|; )jikari-nosync=1/.test(document.cookie)) return (started = Promise.resolve());
  onSyncedWrite(() => {
    if (failures === 0) schedule(1000); // 서버가 안 될 때는 backoff 시계를 지킨다
  });
  window.addEventListener("online", () => void run());
  // 돌아오면 다른 기기의 변경을 받고, 떠날 때는 못 보낸 것을 바로 보낸다
  document.addEventListener("visibilitychange", () => void run());
  const first = navigator.onLine === false ? Promise.resolve() : run();
  return (started = Promise.race([first, new Promise<void>((r) => setTimeout(r, FIRST_WAIT_MS))]));
}
