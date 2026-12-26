"use client";

import { KeepReadings, RubyText } from "./Furigana";
import { TypedChallengeCard } from "./TypedChallengeCard";
import {
  conjugateAll,
  ConjugationError,
  FORM_LABELS_JP,
  FORM_LABELS_KO,
  GROUP_LABELS_JP,
  GROUP_LABELS_KO,
} from "@/lib/conjugation";
import { ALL_CONJUGATION_FORMS, type ConjugationForm, type VerbGroup, type VocabCard } from "@/lib/types";
import { verbRule } from "@/lib/conjugation-rule";
import { identifyForm, isDictionaryForm, mistakenGroup } from "@/lib/identify-form";

export interface ConjugationCardProps {
  verb: VocabCard & { verbGroup: Exclude<VerbGroup, "not_verb"> };
  form: ConjugationForm;
  onResolved: (wasCorrect: boolean) => void;
}

export function ConjugationCard({
  verb,
  form,
  onResolved,
}: ConjugationCardProps) {
  let acceptableAnswers: string[];
  try {
    acceptableAnswers = conjugateAll(
      verb.word,
      verb.reading,
      verb.verbGroup,
      form,
    );
  } catch (e) {
    // Known: this verb/form combination has no valid output. Log + render
    // an empty quiz so the page survives. Anything else is a real bug —
    // surface it instead of swallowing.
    if (!(e instanceof ConjugationError)) throw e;
    console.error(
      `[ConjugationCard] ${e.message} — verb ${verb.word} (${verb.verbGroup})`,
    );
    acceptableAnswers = [];
  }

  return (
    <TypedChallengeCard
      acceptableAnswers={acceptableAnswers}
      memoKey={`conjugation:${verb.id}:${form}`}
      formLabelKo={FORM_LABELS_KO[form]}
      formLabelJp={FORM_LABELS_JP[form]}
      hero={verb.ruby ? <KeepReadings><RubyText text={verb.ruby} /></KeepReadings> : verb.word}
      heroText={verb.word}
      heroFontSizePx={56}
      groupLabelKo={GROUP_LABELS_KO[verb.verbGroup]}
      groupLabelJp={GROUP_LABELS_JP[verb.verbGroup]}
      meaningKo={verb.koreanMeanings[0]}
      identifyWrong={(input) => {
        if (isDictionaryForm(input, verb.word, verb.reading)) return "사전형(원형)";
        const f = identifyForm(input, ALL_CONJUGATION_FORMS, (x) => conjugateAll(verb.word, verb.reading, verb.verbGroup, x), form);
        if (f) return FORM_LABELS_KO[f];
        const g = mistakenGroup(input, verb.word, verb.reading, verb.verbGroup, form);
        return g ? `${GROUP_LABELS_KO[g]}처럼 활용한 꼴` : null;
      }}
      rule={verbRule(verb.word, verb.reading, verb.verbGroup, form)}
      onResolved={onResolved}
    />
  );
}
