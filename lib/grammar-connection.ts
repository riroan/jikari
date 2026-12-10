/**
 * 문형의 접속(接続) — 어떤 꼴에 붙는지. 문법 카드에 「接続」 한 줄로 나온다
 * (components/GrammarConnection). null은 부사·접속사처럼 붙는 꼴이 없는 카드.
 * 문법 카드 id → 한 줄. DB 스키마를 건드리지 않으려고 코드에 둔다.
 */
export const GRAMMAR_CONNECTION: Record<string, string | null> = {};
