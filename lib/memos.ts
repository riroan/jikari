/**
 * 「내 메모」: 카드마다 학습자가 직접 쓰는 연상 메모 (WaniKani의 노트, Anki의 노트 필드).
 * localStorage(서버와 맞춤, lib/device-sync), cardKey(`mode:cardId`) → 메모. 백업의 extras에 들어가 기기를 옮겨도 이어진다.
 * 퀴즈 답 면·공부 카드(components/CardNote)와 오답 노트에서 쓰고 고친다.
 */
import { writeSynced } from "./synced-storage";


export const MEMOS_KEY = "jikari-memos-v1";
/** 메모 수 상한 — 넘치면 가장 오래 손대지 않은 것부터 버린다 (최대 약 300KB). */
export const MEMOS_CAP = 1000;
/** 메모 하나의 글자 수 상한 (코드 포인트). */
export const MEMO_MAX = 300;
export const MEMOS_EVENT = "jikari-memos";

export interface Memo {
  key: string;
  text: string;
  at: number;
}

/**
 * 메모 한 개의 글: 앞뒤 공백 제거, 줄바꿈은 \n으로 맞추고 빈 줄은 하나까지, MEMO_MAX자에서 자른다.
 */
export function cleanMemoText(text: string): string {
  const t = text.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return [...t].slice(0, MEMO_MAX).join("").trim();
}

/** 검증·정규화: localStorage와 백업 가져오기가 같은 규칙을 쓴다. 빈 메모 제거, MEMO_MAX자·CAP 적용. */
export function normalizeMemos(raw: unknown): Memo[] {
  const seen = new Set<string>();
  return Array.isArray(raw)
    ? raw
        .filter(
          (m): m is Memo =>
            !!m && typeof m.key === "string" && m.key.length <= 96 && typeof m.text === "string" && Number.isFinite(m.at),
        )
        .map((m) => ({ key: m.key, text: cleanMemoText(m.text), at: m.at }))
        .filter((m) => m.text)
        .sort((a, b) => b.at - a.at)
        // 같은 카드 메모가 둘이면 가장 최근 것만
        .filter((m) => !seen.has(m.key) && !!seen.add(m.key))
        .slice(0, MEMOS_CAP)
    : [];
}

export function loadMemos(): Memo[] {
  try {
    return normalizeMemos(JSON.parse(localStorage.getItem(MEMOS_KEY) ?? "[]"));
  } catch {
    return [];
  }
}

export function saveMemos(list: Memo[]): void {
  try {
    writeSynced(MEMOS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(MEMOS_EVENT));
  } catch {
    // 저장소 불가: 메모만 남지 않는다.
  }
}

/** 순수: 빈 문자열이면 삭제, MEMO_MAX자 초과는 자름, CAP 초과분은 가장 오래된 것부터 버린다. */
export function applyMemo(list: readonly Memo[], key: string, text: string, now: number): Memo[] {
  const t = cleanMemoText(text);
  const rest = list.filter((m) => m.key !== key);
  if (!t) return rest;
  return [...rest, { key, text: t, at: now }].sort((a, b) => b.at - a.at).slice(0, MEMOS_CAP);
}

export function setMemo(key: string, text: string, now = Date.now()): void {
  try {
    writeSynced(MEMOS_KEY, JSON.stringify(applyMemo(loadMemos(), key, text, now)));
    window.dispatchEvent(new Event(MEMOS_EVENT));
  } catch {
    // 저장소 불가: 메모만 남지 않는다.
  }
}
