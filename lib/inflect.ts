import { conjugateAll, FORM_LABELS_KO } from "./conjugation";
import { ADJ_FORM_LABELS_KO, conjugateAdjAll } from "./adjective";
import { ADJ_FORMS_FOR, ALL_CONJUGATION_FORMS, type VocabCard } from "./types";

export interface Inflection {
  /** 활용된 꼴 (한자 또는 가나 표기) */
  surface: string;
  /** 「과거형」처럼 사람이 읽는 형 이름 */
  label: string;
  /** 수동형·사역형을 한 번 더 활용한 꼴이면 그 수동형·사역형 (裏切られて → 裏切られる) */
  via?: string;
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
        if (f === "passive" || f === "causative") {
          // 1단·来る는 가능형과 수동형이 같다 (食べられない)
          const both = f === "passive" && (g === "ichidan" || /[来こ]られる$/.test(x));
          for (const [end, name] of [["て", "て형"], ["た", "과거"], ["ない", "부정"], ["ます", "정중"], ["ました", "정중 과거"]])
            out.push({ surface: x.replace(/る$/, end), label: `${both ? "가능·수동형" : FORM_LABELS_KO[f]} ${name}`, via: x });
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

type Inflected = { card: VocabCard; label: string };
const cache = new WeakMap<readonly VocabCard[], { one: Map<string, Inflected>; many: Map<string, Inflected[]> }>();

function indexFor(vocab: readonly VocabCard[]) {
  let idx = cache.get(vocab);
  if (!idx) {
    const all = new Map<string, Inflected[]>();
    const words = new Set(vocab.flatMap((c) => [c.word, c.reading]));
    for (const c of vocab)
      for (const inf of inflectionsOf(c)) {
        // 명령형은 드물고 다른 말의 어간과 겹친다(入れ: 入る의 명령형? 入れる의 어간?)
        if (inf.label === FORM_LABELS_KO.imperative) continue;
        // 生まれて는 生まれる의 て형이지 生む의 수동형이 아니다
        if (inf.via && words.has(inf.via)) continue;
        const list = all.get(inf.surface);
        if (!list) all.set(inf.surface, [{ card: c, label: inf.label }]);
        else if (!list.some((x) => x.card.id === c.id)) list.push({ card: c, label: inf.label });
      }
    // 그 자체가 사전형 단어인 꼴은 활용형으로 보지 않는다 (開ける ≠ 開く의 가능형, 見せる ≠ 見る의 사역형 축약)
    for (const c of vocab) {
      all.delete(c.word);
      all.delete(c.reading);
    }
    const one = new Map<string, Inflected>();
    const many = new Map<string, Inflected[]>();
    for (const [surface, list] of all) {
      if (list.length === 1) one.set(surface, list[0]);
      else many.set(surface, list);
    }
    idx = { one, many };
    cache.set(vocab, idx);
  }
  return idx;
}

/**
 * 활용된 꼴 → 원형 단어. 원형 그대로이거나, 모르는 꼴이거나, 여러 단어에서 나오는
 * 꼴(行った: 行く/行う)이면 null — 틀린 원형을 보여 주느니 안 보여 준다.
 */
export function dictionaryFormOf(surface: string, vocab: readonly VocabCard[]): Inflected | null {
  return indexFor(vocab).one.get(surface) ?? null;
}

/** 여러 단어에서 나오는 꼴의 후보들 (通って → 通う·通る). 하나뿐이거나 모르면 []. */
export function ambiguousFormsOf(surface: string, vocab: readonly VocabCard[]): Inflected[] {
  return indexFor(vocab).many.get(surface) ?? [];
}
