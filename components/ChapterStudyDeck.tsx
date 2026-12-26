"use client";

import { useMemo, useState } from "react";
import { ExpressionBack } from "@/components/ExpressionParts";
import { GrammarStudyBody } from "@/components/GrammarStudyBody";
import { KanjiStudyBody } from "@/components/KanjiStudyBody";
import { SentenceFilled } from "@/components/SentenceFilled";
import { StudyCard } from "@/components/StudyCard";
import { VocabStudyBody } from "@/components/VocabStudyBody";
import { useResume } from "@/lib/use-study-deck";
import { studySequence } from "@/lib/chapter-order";
import type {
  ChapterMember,
  ExpressionCard,
  GrammarCard,
  KanjiCard,
  SentenceCard,
  VocabCard,
} from "@/lib/types";

type AnyCard = KanjiCard | VocabCard | SentenceCard | GrammarCard | ExpressionCard;
const BLANK = "＿＿＿";

/**
 * /chapters/[id]?mode=study body — read-only walk through the chapter's cards.
 * Never touches SRS (no store writes). 본문은 낱개 공부 모드와 같은 컴포넌트를 쓴다 —
 * 활용·짝 동사·뜻 주의 같은 줄이 단원에서도 똑같이 보인다.
 */
export function ChapterStudyDeck({
  members: unit,
}: {
  members: Array<{ member: ChapterMember; card: AnyCard }>;
}) {
  const members = useMemo(() => studySequence(unit), [unit]);
  const [i, setI] = useState(0);
  const n = members.length;
  const keys = useMemo(() => members.map(({ member: m }) => `${m.mode}:${m.cardId}`), [members]);
  useResume(n > 0 ? `chapter|${members[0].member.chapterId}` : null, keys, keys, i, setI);
  if (n === 0) return null;
  const { member, card } = members[i % n];
  const step = (d: number) => setI((x) => (x + d + n) % n);

  return (
    <StudyCard
      key={`${member.mode}:${member.cardId}`}
      body={<Body mode={member.mode} card={card} />}
      speak={speakText(member.mode, card)}
      hideable
      position={(i % n) + 1}
      total={n}
      onPrev={() => step(-1)}
      onNext={() => step(1)}
      onRestart={() => setI(0)}
    />
  );
}

function speakText(mode: string, card: AnyCard): string | undefined {
  if (mode === "vocab") return (card as VocabCard).reading;
  if (mode === "sentence") {
    const s = card as SentenceCard;
    return s.sentence.replace(BLANK, s.blank);
  }
  if (mode === "expression") {
    const e = card as ExpressionCard;
    return e.ruby ?? e.expression_jp;
  }
  return undefined;
}

function Body({ mode, card }: { mode: string; card: AnyCard }) {
  switch (mode) {
    case "kanji":
      return <KanjiStudyBody card={card as KanjiCard} />;
    case "vocab":
      return <VocabStudyBody card={card as VocabCard} />;
    case "sentence":
      return <SentenceFilled card={card as SentenceCard} />;
    case "grammar":
      return <GrammarStudyBody card={card as GrammarCard} />;
    case "expression":
      return <ExpressionBack card={card as ExpressionCard} />;
    default:
      return null;
  }
}
