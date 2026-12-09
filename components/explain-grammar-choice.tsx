import { JpNote } from "@/components/JpNote";
import type { GrammarCard } from "@/lib/types";
import { lookupPattern, patternIndexFor, patternsContaining } from "@/lib/grammar-lookup";
import { PARTICLE_INFO } from "@/lib/particle-info";

const jp = { fontFamily: "var(--font-jp-sans)" } as const;

/** 조사 선지의 쓰임 한 줄 (は · 주제 …). 조사 사전에 없으면 null. */
export function explainParticleChoice(choice: string): React.ReactNode | null {
  const key = choice.replace(/\{[^|]*\|[^}]*\}/g, "").trim() || choice;
  const info = PARTICLE_INFO[key];
  return info ? (
    <>
      <span lang="ja" style={jp} className="text-[color:var(--fg)]">{choice}</span>{" "}
      {info.gloss} · {info.label}
    </>
  ) : null;
}

/**
 * 문법 퀴즈 오답 설명: 조사 대조 카드면 고른 조사의 뜻, 문형 카드면 고른 선지가 어느
 * 다른 문형인지 (활용된 꼴도 끝 맞춤으로 찾는다 — lib/grammar-lookup).
 */
export function explainGrammarChoice(
  all: readonly GrammarCard[],
  card: GrammarCard,
  choice: string,
): React.ReactNode | null {
  if (card.type === "particle_contrast") {
    const gloss = PARTICLE_INFO[choice]?.gloss;
    return gloss ? (
      <>
        <span lang="ja" style={jp} className="text-[color:var(--fg)]">{choice}</span>
        {" "}· {gloss}
      </>
    ) : null;
  }
  const other = lookupPattern(patternIndexFor(all), choice);
  if (other) {
    return other.id !== card.id ? (
      <>
        <span lang="ja" style={jp} className="text-[color:var(--fg)]">{other.pattern}</span>
        {" "}· <JpNote text={other.meaningKo} />
      </>
    ) : null;
  }
  // 문형이 아닌 조사 선지 (〜までに 자리에 まで, 〜から 자리에 ので)
  const particle = explainParticleChoice(choice);
  if (particle) return particle;
  // 핵심만 남은 선지 (ばかりです → 〜たばかり / 〜てばかりいる)
  const near = patternsContaining(patternIndexFor(all), choice).filter((p) => p.id !== card.id);
  return near.length ? (
    <>
      {near.map((p, i) => (
        <span key={p.id}>
          {i > 0 && " / "}
          <span lang="ja" style={jp} className="text-[color:var(--fg)]">{p.pattern}</span>
          {" "}· <JpNote text={p.meaningKo} />
        </span>
      ))}
    </>
  ) : null;
}
