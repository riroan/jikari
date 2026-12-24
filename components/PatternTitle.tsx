import { RubyText } from "@/components/Furigana";
import { fitFontSize } from "@/lib/fit-text";
import { parseMarkup, stripMarkup } from "@/lib/jp-markup";

/**
 * 「〜から (이유)」처럼 뒤에 붙은 한국어 구분말을 떼어 낸다. 일본어 괄호(「〜(さ)せて」)는 그대로.
 */
export function splitPattern(pattern: string): { jp: string; note: string | null } {
  const m = /^(.+?)\s*\(([^()]*[가-힣][^()]*)\)$/.exec(pattern);
  return m ? { jp: m[1], note: m[2] } : { jp: pattern, note: null };
}

/** 문형 카드의 큰 제목 — 일본어는 명조로 크게, 구분말은 그 아래 작은 한국어로. */
export function PatternTitle({ pattern }: { pattern: string }) {
  const { jp, note } = splitPattern(pattern);
  const plain = stripMarkup(parseMarkup(jp));
  return (
    <div style={{ containerType: "inline-size" }}>
      <div
        lang="ja"
        className="font-semibold leading-[1.3] text-[color:var(--fg)] break-keep [overflow-wrap:anywhere]"
        style={{
          fontFamily: "var(--font-jp-serif)",
          letterSpacing: "-0.01em",
          // 한 줄에 맞추되 22px 아래로는 줄이지 않는다 — 그보다 길면 줄바꿈.
          fontSize: fitFontSize(plain.length > 10 ? 26 : 34, plain, 22),
        }}
      >
        <RubyText text={jp} />
      </div>
      {note && <div className="mt-1 text-caption text-[color:var(--fg-faint)] break-keep">{note}</div>}
    </div>
  );
}
