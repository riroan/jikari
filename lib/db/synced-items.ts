import "server-only";
import type { RowDataPacket } from "mysql2";
import { REVIEW_LOG_CAP } from "../review-log";
import { incomingWins, LOG_STORE, type SyncReply, type SyncRow } from "../sync-merge";
import { getPool } from "./client";

const LOCK = "jikari:sync";
const COUNTER = ["", "seq"] as const;

interface Row extends RowDataPacket {
  store: string;
  item: string;
  value: string | null;
  changed_at: number;
  seq: number;
}
const id = (store: string, item: string) => `${store}\n${item}`;
const toRow = (r: Row): SyncRow => [r.store, r.item, r.value, Number(r.changed_at)];

/** 기기의 바뀐 항목을 합치고, 그 기기가 아직 못 받은 항목을 돌려준다. */
export async function syncItems(sinceIn: number, incoming: readonly SyncRow[]): Promise<SyncReply> {
  const conn = await getPool().getConnection();
  let locked = false;
  try {
    const [lr] = await conn.query<RowDataPacket[]>("SELECT GET_LOCK(?, 10) AS l", [LOCK]);
    if (Number(lr[0]?.l) !== 1) throw new Error("sync lock timeout");
    locked = true;
    await conn.beginTransaction();

    const [cr] = await conn.query<Row[]>("SELECT seq FROM synced_items WHERE store = ? AND item = ?", [...COUNTER]);
    let seq = Number(cr[0]?.seq ?? 0);
    if (sinceIn > seq) {
      await conn.rollback();
      return { seq, rows: [], reset: true };
    }

    // 같은 항목이 두 번 오면 뒤의 것
    const changes = [...new Map(incoming.map((r) => [id(r[0], r[1]), r])).values()];
    const accepted = new Set<string>();
    const lost: SyncRow[] = [];
    if (changes.length > 0) {
      const [cur] = await conn.query<Row[]>(
        "SELECT store, item, value, changed_at, seq FROM synced_items WHERE (store, item) IN (?)",
        [changes.map((r) => [r[0], r[1]])],
      );
      const current = new Map(cur.map((r) => [id(r.store, r.item), r]));
      const now = Date.now();
      const next = seq + 1;
      const write: [string, string, string | null, number, number][] = [];
      for (const [store, item, value, atIn] of changes) {
        const at = Math.min(atIn, now); // 앞서 가는 기기 시계가 다른 기기를 계속 이기지 않게
        const c = current.get(id(store, item));
        if (c && c.value === value) accepted.add(id(store, item));
        else if (c && !incomingWins(store, { value: c.value, at: Number(c.changed_at) }, { value, at })) lost.push(toRow(c));
        else {
          accepted.add(id(store, item));
          write.push([store, item, value, at, next]);
        }
      }
      if (write.length > 0) {
        seq = next;
        write.push([...COUNTER, null, now, seq]);
        await conn.query(
          "INSERT INTO synced_items (store, item, value, changed_at, seq) VALUES ? ON DUPLICATE KEY UPDATE value = VALUES(value), changed_at = VALUES(changed_at), seq = VALUES(seq)",
          [write],
        );
        if (write.some((w) => w[0] === LOG_STORE)) {
          // 답변 기록은 최근 것만. 항목 이름이 시각으로 시작해 이름순이 곧 시간순이다.
          const [old] = await conn.query<Row[]>(
            "SELECT item FROM synced_items WHERE store = ? ORDER BY item DESC LIMIT 1 OFFSET ?",
            [LOG_STORE, REVIEW_LOG_CAP],
          );
          if (old[0]) await conn.query("DELETE FROM synced_items WHERE store = ? AND item <= ?", [LOG_STORE, old[0].item]);
        }
      }
    }

    const [fresh] = await conn.query<Row[]>(
      "SELECT store, item, value, changed_at, seq FROM synced_items WHERE seq > ? AND store <> ''",
      [sinceIn],
    );
    await conn.commit();
    const rows = new Map<string, SyncRow>(lost.map((r) => [id(r[0], r[1]), r]));
    for (const r of fresh) if (!accepted.has(id(r.store, r.item))) rows.set(id(r.store, r.item), toRow(r));
    return { seq, rows: [...rows.values()] };
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    if (locked) await conn.query("SELECT RELEASE_LOCK(?)", [LOCK]).catch(() => {});
    conn.release();
  }
}
