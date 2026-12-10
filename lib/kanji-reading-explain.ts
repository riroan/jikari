import type { KanjiCard } from "./types";
import { normalizeJapanese } from "./normalize";

const norm = (r: string) => normalizeJapanese(r.replace(/[.．\-]/g, ""));

export type KanjiReadingNote =
  | { kind: "other-type"; label: "음독" | "훈독" }
  | { kind: "owners"; kanji: string[] };

/**
 * 틀린 읽기(고른 선지·입력)가 무엇인지:
 * 이 한자의 다른 종류 읽기면 그걸 알려 주고 (음독을 물었는데 훈독을 씀),
 * 아니면 같은 종류로 그렇게 읽는 다른 한자 (최대 3자). 둘 다 아니면 null.
 */
export function explainKanjiReading(
  all: readonly KanjiCard[],
  card: KanjiCard,
  asked: "on" | "kun",
  input: string,
): KanjiReadingNote | null {
  const x = norm(input);
  if (!x) return null;
  const other = asked === "on" ? card.kunReadings : card.onReadings;
  if (other.some((r) => norm(r) === x)) return { kind: "other-type", label: asked === "on" ? "훈독" : "음독" };
  const owners = all
    .filter((k) => k.id !== card.id && (asked === "on" ? k.onReadings : k.kunReadings).some((r) => norm(r) === x))
    .slice(0, 3)
    .map((k) => k.kanji);
  return owners.length ? { kind: "owners", kanji: owners } : null;
}
