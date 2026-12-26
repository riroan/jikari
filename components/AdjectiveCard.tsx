"use client";

import { KeepReadings, RubyText } from "./Furigana";
import { TypedChallengeCard } from "./TypedChallengeCard";
import {
  ADJ_FORM_LABELS_JP,
  ADJ_FORM_LABELS_KO,
  ADJ_GROUP_LABELS_JP,
  ADJ_GROUP_LABELS_KO,
  AdjectiveConjugationError,
  conjugateAdjAll,
} from "@/lib/adjective";
import { ADJ_FORMS_FOR, type AdjectiveForm, type AdjGroup, type VocabCard } from "@/lib/types";
import { adjRule } from "@/lib/conjugation-rule";
import { identifyForm, isDictionaryForm, mistakenAdjGroup } from "@/lib/identify-form";

export interface AdjectiveCardProps {
  adj: VocabCard & { adjGroup: Exclude<AdjGroup, "not_adj"> };
  form: AdjectiveForm;
  onResolved: (wasCorrect: boolean) => void;
}

export function AdjectiveCard({ adj, form, onResolved }: AdjectiveCardProps) {
  let acceptableAnswers: string[];
  try {
    acceptableAnswers = conjugateAdjAll(
      adj.word,
      adj.reading,
      adj.adjGroup,
      form,
    );
  } catch (e) {
    // Known: this adj/form combination has no valid output. Log + render
    // an empty quiz so the page survives. Anything else is a real bug —
    // surface it instead of swallowing.
    if (!(e instanceof AdjectiveConjugationError)) throw e;
    console.error(
      `[AdjectiveCard] ${e.message} — adj ${adj.word} (${adj.adjGroup})`,
    );
    acceptableAnswers = [];
  }

  return (
    <TypedChallengeCard
      acceptableAnswers={acceptableAnswers}
      memoKey={`adjective:${adj.id}:${form}`}
      formLabelKo={ADJ_FORM_LABELS_KO[form]}
      formLabelJp={ADJ_FORM_LABELS_JP[form]}
      hero={adj.ruby ? <KeepReadings><RubyText text={adj.ruby} /></KeepReadings> : adj.word}
      heroText={adj.word}
      heroFontSizePx={56}
      groupLabelKo={ADJ_GROUP_LABELS_KO[adj.adjGroup]}
      groupLabelJp={ADJ_GROUP_LABELS_JP[adj.adjGroup]}
      meaningKo={adj.koreanMeanings[0]}
      identifyWrong={(input) => {
        if (isDictionaryForm(input, adj.word, adj.reading)) return "원형";
        const f = identifyForm(input, ADJ_FORMS_FOR[adj.adjGroup], (x) => conjugateAdjAll(adj.word, adj.reading, adj.adjGroup, x), form);
        if (f) return ADJ_FORM_LABELS_KO[f];
        const g = mistakenAdjGroup(input, adj.word, adj.reading, adj.adjGroup, form);
        return g ? `${ADJ_GROUP_LABELS_KO[g]}처럼 활용한 꼴` : null;
      }}
      rule={adjRule(adj.word, adj.adjGroup, form)}
      onResolved={onResolved}
    />
  );
}
