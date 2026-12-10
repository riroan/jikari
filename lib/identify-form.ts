import { normalizeJapanese, matchesAnyAnswer } from "./normalize";
import { conjugateAll } from "./conjugation";
import { conjugateAdjAll } from "./adjective";
import type { AdjectiveForm, AdjGroup, ConjugationForm, VerbGroup } from "./types";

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

/**
 * る 동사의 그룹 착각: 帰る를 2그룹처럼(かえます), 食べる를 1그룹처럼(たべります) 활용했으면
 * 착각한 그룹을 돌려준다. 활용이 실패하는 형은 null.
 */
export function mistakenGroup(
  input: string,
  word: string,
  reading: string,
  group: VerbGroup,
  form: ConjugationForm,
): VerbGroup | null {
  const other = group === "godan" ? "ichidan" : group === "ichidan" ? "godan" : null;
  if (!other || !reading.endsWith("る")) return null;
  let answers: string[];
  try {
    answers = conjugateAll(word, reading, other, form);
  } catch {
    return null;
  }
  return matchesAnyAnswer(input, answers, normalizeJapanese) ? other : null;
}

/**
 * い로 끝나는 な형용사를 い형용사처럼(きれくない), い형용사를 な형용사처럼(たかいじゃない)
 * 활용했으면 착각한 그룹을 돌려준다.
 */
export function mistakenAdjGroup(
  input: string,
  word: string,
  reading: string,
  group: AdjGroup,
  form: AdjectiveForm,
): AdjGroup | null {
  const other = group === "i_adj" ? "na_adj" : group === "na_adj" && reading.endsWith("い") ? "i_adj" : null;
  if (!other) return null;
  let answers: string[];
  try {
    answers = conjugateAdjAll(word, reading, other, form);
  } catch {
    return null;
  }
  return matchesAnyAnswer(input, answers, normalizeJapanese) ? other : null;
}
