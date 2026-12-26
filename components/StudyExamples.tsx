import { ANSWER_MARK, RubyText, stripRuby } from "@/components/Furigana";
import { SpeakButton } from "@/components/SpeakButton";

/** 공부 카드의 예문 목록 — 단어·문법이 같은 모양을 쓴다. */
export function StudyExamples({ items }: { items: readonly { jp: string; ko: string }[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="border-t border-[color:var(--line)]">
      {items.map((ex, i) => (
        <li key={`${ex.jp}:${i}`} className="flex items-center gap-2 py-3 border-b last:border-b-0 border-[color:var(--line)]">
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <span lang="ja" className="text-[18px] leading-loose text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
              <RubyText text={ex.jp} markProps={ANSWER_MARK} />
            </span>
            <span data-answer className="text-small text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{ex.ko}</span>
          </div>
          <SpeakButton text={stripRuby(ex.jp)} />
        </li>
      ))}
    </ul>
  );
}
