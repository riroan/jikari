import { GRAMMAR_CONNECTION } from "@/lib/grammar-connection";

const JP = /([ぁ-ゖァ-ヺー一-鿿々〜]+)/;

/**
 * 접속(接続): 이 문형이 어떤 꼴에 붙는지 — 「동사 て형 + から」. 문형 이름과 뜻만으로는
 * 직접 문장을 만들 때 앞을 어떤 꼴로 바꿔야 하는지 알 수 없다. 부사·접속사처럼 붙는 꼴이
 * 없는 카드는 아무것도 그리지 않는다 (lib/grammar-connection.ts).
 */
export function GrammarConnection({ id, labeled = false }: { id: string; labeled?: boolean }) {
  const text = GRAMMAR_CONNECTION[id];
  if (!text) return null;
  const body = (
    <span className="text-meta text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]" data-testid="grammar-connection">
      {text.split(JP).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }} className="text-[color:var(--fg)]">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </span>
  );
  if (!labeled) return body;
  return (
    <div className="flex flex-col gap-1">
      <div className="text-caption text-[color:var(--fg-faint)] tracking-tab">接続</div>
      {body}
    </div>
  );
}
