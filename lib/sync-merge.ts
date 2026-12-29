/** 기기 동기화에서 서버와 클라이언트가 같이 쓰는 형식과 규칙 (lib/device-sync, lib/db/synced-items). */

/** [묶음, 항목, 값(지웠으면 null), 바뀐 시각 ms] */
export type SyncRow = [store: string, item: string, value: string | null, at: number];

export interface SyncReply {
  /** 다음에 이 번호 뒤부터 받으면 된다 */
  seq: number;
  rows: SyncRow[];
  /** 서버 기록이 새로 시작됐다 (DB 교체) — 클라이언트는 처음부터 다시 맞춘다 */
  reset?: true;
}

export const LOG_STORE = "log";
export const PASSAGE_STORE = "passages";
export const MAX_ITEM = 191;
export const MAX_VALUE = 1_000_000;
/** 한 번에 보내는 항목 수 */
export const MAX_ROWS = 1500;

/** 들어온 값이 서버 값을 바꾸나. 짧은 글은 많이 맞힌 쪽, 나머지는 나중에 바뀐 쪽. */
export function incomingWins(store: string, current: { value: string | null; at: number }, incoming: { value: string | null; at: number }): boolean {
  if (store === PASSAGE_STORE) return incoming.value !== null && Number(incoming.value) > Number(current.value ?? -1);
  return incoming.at > current.at;
}

export function isSyncRow(r: unknown): r is SyncRow {
  return (
    Array.isArray(r) &&
    typeof r[0] === "string" && /^[a-z]{1,32}$/.test(r[0]) &&
    typeof r[1] === "string" && r[1].length > 0 && r[1].length <= MAX_ITEM &&
    (r[2] === null || (typeof r[2] === "string" && r[2].length <= MAX_VALUE)) &&
    Number.isSafeInteger(r[3]) && r[3] >= 0
  );
}
