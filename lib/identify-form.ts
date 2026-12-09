import { normalizeJapanese, matchesAnyAnswer } from "./normalize";

/**
 * 틀린 입력이 같은 단어의 다른 활용형과 맞으면 그 형을 돌려준다.
 * 「た형을 물었는데 て형을 썼다」처럼 무엇을 헷갈렸는지 짚어 주는 데 쓴다.
 * 형마다 활용이 실패(throw)할 수 있어 그 형은 건너뛴다.
 */
export function identifyForm<F extends string>(
  input: string,
  forms: readonly F[],
  answersOf: (form: F) => string[],
  asked: F,
): F | null {
  if (normalizeJapanese(input).length === 0) return null;
  for (const f of forms) {
    if (f === asked) continue;
    let answers: string[];
    try {
      answers = answersOf(f);
    } catch {
      continue;
    }
    if (matchesAnyAnswer(input, answers, normalizeJapanese)) return f;
  }
  return null;
}

/** 입력이 원형(사전형) 그대로인지 — 활용을 안 하고 낸 경우. */
export function isDictionaryForm(input: string, word: string, reading: string): boolean {
  return matchesAnyAnswer(input, [word, reading], normalizeJapanese);
}
