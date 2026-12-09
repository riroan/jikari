import { conjugateAll, FORM_LABELS_KO } from "./conjugation";
import { ADJ_FORM_LABELS_KO, conjugateAdjAll } from "./adjective";
import { ADJ_FORMS_FOR, ALL_CONJUGATION_FORMS, type VocabCard } from "./types";

export interface Inflection {
  /** 활용된 꼴 (한자 또는 가나 표기) */
  surface: string;
  /** 「과거형」처럼 사람이 읽는 형 이름 */
  label: string;
}

/**
 * 동사·형용사의 활용형 전부 + 회화에서 흔한 파생형(〜なかった, 〜ました, 〜ている…).
 * 한자·가나 표기 둘 다. 활용이 안 되는 형은 건너뛴다. 검색과 문장 정답 면에서 쓴다.
 */
export function inflectionsOf(c: VocabCard): Inflection[] {
  const out: Inflection[] = [];
  const g = c.verbGroup;
  const a = c.adjGroup;
  if (g && g !== "not_verb") {
    for (const f of ALL_CONJUGATION_FORMS) {
      let xs: string[];
      try {
        xs = conjugateAll(c.word, c.reading, g, f);
      } catch {
        continue;
      }
      for (const x of xs) {
        out.push({ surface: x, label: FORM_LABELS_KO[f] });
        if (f === "nai") out.push({ surface: x.replace(/ない$/, "なかった"), label: "과거부정형" });
        if (f === "masu") {
          out.push({ surface: x.replace(/ます$/, "ました"), label: "정중 과거" });
          out.push({ surface: x.replace(/ます$/, "ません"), label: "정중 부정" });
          out.push({ surface: x.replace(/ます$/, "ませんでした"), label: "정중 과거부정" });
        }
        if (f === "te") {
          out.push({ surface: x + "いる", label: "진행·상태(〜ている)" });
          out.push({ surface: x + "います", label: "진행·상태(〜ています)" });
          out.push({ surface: x + "いた", label: "진행·상태 과거(〜ていた)" });
          out.push({ surface: x + "ください", label: "부탁(〜てください)" });
        }
      }
    }
  } else if (a && a !== "not_adj") {
    for (const f of ADJ_FORMS_FOR[a]) {
      try {
        for (const x of conjugateAdjAll(c.word, c.reading, a, f)) out.push({ surface: x, label: ADJ_FORM_LABELS_KO[f] });
      } catch {
        /* 이 형은 없음 */
      }
    }
  }
  return out;
}

const cache = new WeakMap<readonly VocabCard[], Map<string, { card: VocabCard; label: string }>>();

/**
 * 활용된 꼴 → 원형 단어. 원형 그대로이거나, 모르는 꼴이거나, 여러 단어에서 나오는
 * 꼴(行った: 行く/行う)이면 null.
 */
export function dictionaryFormOf(
  surface: string,
  vocab: readonly VocabCard[],
): { card: VocabCard; label: string } | null {
  let map = cache.get(vocab);
  if (!map) {
    map = new Map();
    const ambiguous = new Set<string>();
    for (const c of vocab)
      for (const inf of inflectionsOf(c)) {
        // 명령형은 드물고 다른 말의 어간과 겹친다(入れ: 入る의 명령형? 入れる의 어간?)
        if (inf.label === FORM_LABELS_KO.imperative) continue;
        const prev = map.get(inf.surface);
        if (prev && prev.card.id !== c.id) ambiguous.add(inf.surface);
        else if (!prev) map.set(inf.surface, { card: c, label: inf.label });
      }
    // 두 단어에서 같은 꼴이 나오면(行った: 行く/行う) 틀린 원형을 보여 주느니 안 보여 준다
    for (const a of ambiguous) map.delete(a);
    // 그 자체가 사전형 단어인 꼴은 활용형으로 보지 않는다 (開ける ≠ 開く의 가능형, 見せる ≠ 見る의 사역형 축약)
    for (const c of vocab) {
      map.delete(c.word);
      map.delete(c.reading);
    }
    cache.set(vocab, map);
  }
  const hit = map.get(surface);
  return hit && hit.card.word !== surface && hit.card.reading !== surface ? hit : null;
}
