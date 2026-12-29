import { writeSynced } from "./synced-storage";
import { idsOf, levelOf, type LevelSubject } from "./levels";
import type { JLPTLevel } from "./types";

type Cards = Parameters<typeof idsOf>[1] & {
  vocabByWord: ReadonlyMap<string, { freq?: number }>;
};

/** 빈도를 모르는 카드(활용된 빈칸 飲んで 등)는 중간쯤 — word-frequency의 UNKNOWN과 같은 값. */
const UNKNOWN_FREQ = 42;

function freqOf(subject: LevelSubject, id: string, cs: Cards): number {
  const f =
    subject === "kanji" ? cs.kanjiById.get(id)?.freq
    : subject === "sentence" ? cs.vocabByWord.get(cs.sentenceById.get(id)?.blank ?? "")?.freq
    : subject === "vocab" || subject === "conjugation" || subject === "adjective" ? cs.vocabById.get(id)?.freq
    : undefined;
  return f ?? UNKNOWN_FREQ;
}

/**
 * 공부 화면의 고정 순서: 쉬운 레벨(N5)부터, 같은 레벨 안에서는 자주 쓰이는 것부터, 그래도 같으면 id순.
 * 내 레이팅이나 학습 기록에 기대지 않는다 — 언제 들어와도 같은 줄이어야 "몇 번째"가 뜻을 갖는다.
 */
export function studyOrder(subject: LevelSubject, ids: readonly string[], cs: Cards): string[] {
  return ids
    .map((id) => ({ id, level: levelOf(subject, id, cs) ?? (4 as JLPTLevel), freq: freqOf(subject, id, cs) }))
    .sort((a, b) => b.level - a.level || b.freq - a.freq || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((x) => x.id);
}

/**
 * 마지막으로 본 카드의 자리. 그 카드가 이번 덱에서 빠졌으면(「다시 안 보기」 등) 순서상 바로 다음 카드.
 * order는 빠진 카드까지 든 전체 줄, deck은 그중 이번에 보여 줄 것.
 */
export function resumeIndex(order: readonly string[], deck: readonly string[], last: string | undefined): number {
  const at = last === undefined ? -1 : order.indexOf(last);
  if (at < 0) return 0;
  const left = new Set(order.slice(at));
  return Math.max(0, deck.findIndex((id) => left.has(id)));
}

export const STUDY_POS_KEY = "jikari-study-pos";

/** 덱마다 마지막으로 본 카드 id (서버와 맞춤, lib/device-sync). */
export function loadStudyPos(): Record<string, string> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STUDY_POS_KEY) ?? "{}");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveStudyPos(deckKey: string, id: string): void {
  try {
    writeSynced(STUDY_POS_KEY, JSON.stringify({ ...loadStudyPos(), [deckKey]: id }));
  } catch {
    // 저장이 막힌 환경에서는 처음부터 시작할 뿐이다
  }
}
