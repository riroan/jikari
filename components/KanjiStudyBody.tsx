"use client";

import { KanjiStrokes } from "@/components/KanjiStrokes";
import { KanjiPartsRow, WordPager } from "@/components/KanjiBack";
import { SinoKoreanHint } from "@/components/SinoKoreanHint";
import { useCardsStore } from "@/lib/cards-store";
import { wordsWithKanji } from "@/lib/kanji-words";
import type { KanjiCard } from "@/lib/types";
import { splitOkurigana } from "@/lib/joyo";
import { speak } from "@/lib/tts";

/** 한자 공부 카드 본문 — /kanji 공부 모드와 오늘의 한 판(/today)이 같이 쓴다. */
export function KanjiStudyBody({ card }: { card: KanjiCard }) {
  // 공부 화면: 큰 한자 → 훈음 → 음독/훈독 칩 → 예시 단어(3개씩 넘김). 답에 해당하는 곳은
  // data-answer로 표시해 "답 가리기"(StudyCard)에서 흐려진다.
  const vocab = useCardsStore((s) => s.vocab);
  const words = wordsWithKanji(card.kanji, vocab, 30);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-1 pt-2">
        <div
          lang="ja"
          className="text-[96px] leading-none font-semibold text-[color:var(--fg)]"
          style={{ fontFamily: "var(--font-jp-serif)" }}
        >
          {card.kanji}
        </div>
        <div data-answer className="mt-2 text-body text-[color:var(--fg-soft)]">
          {card.koreanMeaning} {card.koreanSound.join("·")}
        </div>
      </div>
      <div data-answer className="flex flex-col gap-2">
        <ReadingChips label="음독" kanji={card.kanji} readings={card.onReadings} />
        <ReadingChips label="훈독" kanji={card.kanji} readings={card.kunReadings} okurigana />
        <SinoKoreanHint koreanSound={card.koreanSound} onReadings={card.onReadings} />
      </div>
      <KanjiPartsRow kanji={card.kanji} />
      <KanjiStrokes kanji={card.kanji} />
      {words.length > 0 && <WordPager words={words} />}
    </div>
  );
}

/** 음독/훈독 한 줄: 작은 라벨 칩 + 읽기. 훈독의 오쿠리가나(かた「る」)는 흐리게. */
function ReadingChips({
  label,
  kanji,
  readings,
  okurigana = false,
}: {
  label: string;
  kanji: string;
  readings: readonly string[];
  okurigana?: boolean;
}) {
  if (readings.length === 0) return null;
  return (
    <div className="flex items-baseline gap-3">
      <span className="shrink-0 px-1.5 py-0.5 rounded-sm border border-[color:var(--line)] bg-[color:var(--bg-deep)] text-tiny text-[color:var(--fg-faint)]">
        {label}
      </span>
      <span lang="ja" className="text-body text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
        {readings.map((r, i) => {
          const [stem, okuri] = okurigana ? splitOkurigana(kanji, r) : [r, ""];
          return (
            <span key={r}>
              {i > 0 && <span className="text-[color:var(--fg-faint)]">, </span>}
              {/* 누르면 그 읽기를 들려준다 */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speak(r);
                }}
                aria-label={`${r} 발음 듣기`}
                className="hit-44 min-h-[32px] underline decoration-[color:var(--line)] decoration-dotted underline-offset-4 hover:decoration-[color:var(--fg-soft)]"
              >
                {stem}
                {okuri && <span className="text-[color:var(--fg-faint)]">{okuri}</span>}
              </button>
            </span>
          );
        })}
      </span>
    </div>
  );
}
