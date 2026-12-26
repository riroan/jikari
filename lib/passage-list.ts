import { PASSAGES } from "./passages";

/** 읽은 글마다 맞힌 수 (이 기기만). */
const STORE_KEY = "jikari:passages";

export function loadScores(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveScore(id: string, correct: number) {
  try {
    const all = loadScores();
    all[id] = Math.max(all[id] ?? 0, correct);
    localStorage.setItem(STORE_KEY, JSON.stringify(all));
  } catch {
    // 저장이 막힌 환경(사생활 보호 모드)에서는 기록만 건너뛴다
  }
}

export const PASSAGE_LEVEL = { 5: "N5", 4: "N4", 3: "N3", 2: "N2" } as const;
export const PASSAGE_LEVELS = [5, 4, 3, 2] as const;
/** 목록·"다음 글" 순서: 쉬운 레벨부터 */
export const ORDERED_PASSAGES = PASSAGE_LEVELS.flatMap((l) => PASSAGES.filter((p) => p.level === l));
