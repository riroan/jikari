import type { MixEntry } from "@/components/MixRun";
import { useStore } from "./store";
import { useCardsStore } from "./cards-store";
import { getExpression, getGrammar, getKanji, getSentence, getVocab } from "./data";
import { REVIEW_KANJI_KEY, buildReviewDeck, type ReviewMode } from "./review-deck";
import { ADJ_FORMS_FOR, ALL_CONJUGATION_FORMS, BASIC_FORMS } from "./types";
import type { AdjectiveForm, ConjugationForm, VocabCard } from "./types";

type Verb = VocabCard & { verbGroup: "godan" | "ichidan" | "irregular" };
type Adj = VocabCard & { adjGroup: "i_adj" | "na_adj" };

/** `verbId:suffix` → 카드 id와 접미. 활용/형용사 상태 키 형식이다. */
const split = (cardId: string): [string, string] => {
  const i = cardId.lastIndexOf(":");
  return [cardId.slice(0, i), cardId.slice(i + 1)];
};

const verb = (id: string) => {
  const v = useCardsStore.getState().vocabById.get(id);
  return v && (v.verbGroup === "godan" || v.verbGroup === "ichidan" || v.verbGroup === "irregular")
    ? (v as Verb) : undefined;
};
const adj = (id: string) => {
  const v = useCardsStore.getState().vocabById.get(id);
  return v && (v.adjGroup === "i_adj" || v.adjGroup === "na_adj") ? (v as Adj) : undefined;
};
const formOf = (suffix: string, i: number): ConjugationForm | undefined =>
  suffix === "basic" ? BASIC_FORMS[i % BASIC_FORMS.length]
  : ALL_CONJUGATION_FORMS.find((f) => f === suffix);

/** 설정 「오늘의 복습에 한자 카드」가 켜져 있는지. */
export function reviewsKanji(): boolean {
  try {
    return localStorage.getItem(REVIEW_KANJI_KEY) !== "off";
  } catch {
    return true; // localStorage를 못 쓰면 기본(포함)
  }
}

export type ReviewItem = { mode: ReviewMode; cardId: string };

/** 지금 기한이 된 8과목 카드를 하루 목표 수까지 뽑는다. */
export function pickReview(): ReviewItem[] {
  const cs = useCardsStore.getState();
  const withKanji = reviewsKanji();
  const sentences = new Set(cs.sentenceIds);
  const particles = new Set(cs.particleIds);
  return buildReviewDeck(
    useStore.getState().learningStates,
    Date.now(),
    (m, id) => {
      switch (m) {
        case "sentence": return sentences.has(id) && !!getSentence(id);
        case "particle": return particles.has(id) && !!getSentence(id);
        case "kanji": return withKanji && !!getKanji(id);
        case "vocab": return !!getVocab(id);
        case "grammar": return !!getGrammar(id);
        case "expression": return !!getExpression(id);
        case "conjugation": { const [v, f] = split(id); return !!verb(v) && !!formOf(f, 0); }
        case "adjective": {
          const [v, f] = split(id);
          const a = adj(v);
          return !!a && (ADJ_FORMS_FOR[a.adjGroup] as readonly string[]).includes(f);
        }
      }
    },
    useStore.getState().settings.dailyGoal,
  );
}

/** 뽑은 항목을 화면에 낼 문제로 (그 사이 사라진 카드는 뺀다). */
export function toEntries(items: readonly ReviewItem[]): MixEntry[] {
  const out: MixEntry[] = [];
  items.forEach(({ mode, cardId }, i) => {
    const key = `${mode}:${cardId}`;
    if (mode === "conjugation" || mode === "adjective") {
      const [v, f] = split(cardId);
      if (mode === "conjugation") {
        const card = verb(v);
        const form = formOf(f, i);
        if (card && form) out.push({ key, subject: mode, card, form });
      } else {
        const card = adj(v);
        if (card) out.push({ key, subject: mode, card, form: f as AdjectiveForm });
      }
      return;
    }
    const card =
      mode === "kanji" ? getKanji(cardId)
      : mode === "vocab" ? getVocab(cardId)
      : mode === "grammar" ? getGrammar(cardId)
      : mode === "expression" ? getExpression(cardId)
      : getSentence(cardId);
    if (card) out.push({ key, subject: mode, card });
  });
  return out;
}
