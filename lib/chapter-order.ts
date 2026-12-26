import { blankSurfaces } from "./chapter-match";
import type { CardMode, ChapterMember, KanjiCard, SentenceCard, VocabCard } from "./types";

/** 단원 설정에서 순서를 정하는 데 쓰는 부분 (data/chapters.config의 ChapterDef). */
interface AuthoredUnit {
  id: string;
  match: { vocabWords?: string[]; kanji?: string[]; sentenceIds?: string[]; grammarIds?: string[]; expressionIds?: string[] };
}

/**
 * 단원 카드를 설정에 적은 순서로. DB는 순서를 갖지 않아 그냥 읽으면 글자순이 된다 —
 * 雨雲·雷雨·霧雨처럼 묶어 적은 것이 흩어졌다. 키워드로 딸려 온 단어는 그 뒤에 자주 쓰는 순.
 */
export function authoredOrder(
  members: readonly ChapterMember[],
  units: readonly AuthoredUnit[],
  freqOf: (word: string) => number,
): ChapterMember[] {
  const ranks = new Map<string, Map<string, number>>();
  for (const u of units) {
    const m = new Map<string, number>();
    const put = (mode: CardMode, ids?: string[]) => ids?.forEach((id, i) => m.set(`${mode}:${id}`, i));
    put("vocab", u.match.vocabWords);
    put("kanji", u.match.kanji);
    put("sentence", u.match.sentenceIds);
    put("grammar", u.match.grammarIds);
    put("expression", u.match.expressionIds);
    ranks.set(u.id, m);
  }
  const EXTRA = 10_000;
  return members
    .map((x, i) => {
      // 「グラス(食器)」처럼 카드 id에 구별용 꼬리가 붙은 단어는 앞부분이 설정에 적은 단어다
      const id = x.mode === "vocab" ? x.cardId.replace(/\(.*$/, "") : x.cardId;
      const rank = ranks.get(x.chapterId)?.get(`${x.mode}:${id}`);
      return { x, i, rank: rank ?? EXTRA - (x.mode === "vocab" ? freqOf(id) : 0) };
    })
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map((e) => e.x);
}

/** 단어 이만큼마다 그 단어의 문장이 이어진다. */
const BLOCK = 5;

type Entry<C> = { member: ChapterMember; card: C };

/**
 * 단원 공부 순서: 문법 → 단어 다섯(과 거기 처음 나오는 한자) → 그 단어들의 문장 → 다음 다섯 … → 나머지.
 * 단어를 다 넘긴 뒤에야 문장이 나오면 무슨 단어였는지 잊은 채 읽게 된다.
 */
export function studySequence<C>(members: readonly Entry<C>[]): Entry<C>[] {
  const of = (mode: CardMode) => members.filter((m) => m.member.mode === mode);
  const words = of("vocab");
  if (words.length === 0) return [...members];
  const text = words.map((w) => (w.card as unknown as VocabCard).word).join("");
  const kanji = of("kanji");
  const kanjiLeft = new Map(kanji.map((k) => [(k.card as unknown as KanjiCard).kanji, k]));
  const sentencesLeft = new Set(of("sentence"));
  const out: Entry<C>[] = [
    ...of("grammar"),
    ...kanji.filter((k) => !text.includes((k.card as unknown as KanjiCard).kanji)),
  ];
  for (let i = 0; i < words.length; i += BLOCK) {
    const block = words.slice(i, i + BLOCK);
    for (const w of block) {
      out.push(w);
      for (const ch of new Set((w.card as unknown as VocabCard).word)) {
        const k = kanjiLeft.get(ch);
        if (!k) continue;
        out.push(k);
        kanjiLeft.delete(ch);
      }
    }
    const surfaces = blankSurfaces(block.map((w) => w.card as unknown as VocabCard));
    for (const s of sentencesLeft) {
      if (!surfaces.has((s.card as unknown as SentenceCard).blank)) continue;
      out.push(s);
      sentencesLeft.delete(s);
    }
  }
  return [...out, ...sentencesLeft, ...of("expression")];
}
