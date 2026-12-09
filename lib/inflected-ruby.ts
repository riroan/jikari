import type { VocabCard } from "./types";

/**
 * 단어 카드 루비의 앞쪽 한자 부분 + 활용된 꼴의 나머지: ({止|と}める, 止めます) → {止|と}めます.
 * 꼴이 카드의 한자 부분으로 시작하지 않으면(가나 표기 등) null.
 */
export function inflectedRuby(card: VocabCard, surface: string): string | null {
  const head = card.ruby?.match(/^(?:\{[^}]+\})+/)?.[0];
  const lead = head?.replace(/\{([^|}]+)\|[^}]*\}/g, "$1");
  if (!head || !lead || !surface.startsWith(lead)) return null;
  return head + surface.slice(lead.length);
}
