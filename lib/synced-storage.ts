/**
 * 서버와 맞출 localStorage 값을 쓰는 자리. 화면은 localStorage를 바로 읽고 쓰므로 오프라인에서도 그대로 돌고,
 * 쓴 사실만 lib/device-sync에 알려 조금 뒤 서버로 보내게 한다. 동기화가 켜지기 전이면 그냥 쓰기만 한다.
 */
let notify: (() => void) | null = null;
export function onSyncedWrite(cb: (() => void) | null): void {
  notify = cb;
}

/** localStorage.setItem과 같다 (저장이 막혀 있으면 똑같이 throw). */
export function writeSynced(key: string, value: string): void {
  localStorage.setItem(key, value);
  notify?.();
}

export function removeSynced(key: string): void {
  localStorage.removeItem(key);
  notify?.();
}
