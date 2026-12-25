/**
 * 문형의 접속(接続) — 어떤 꼴에 붙는지. 문법 카드에 「接続」 한 줄로 나온다
 * (components/GrammarConnection). null은 부사·접속사처럼 붙는 꼴이 없는 카드.
 * 문법 카드 id → 한 줄. DB 스키마를 건드리지 않으려고 코드에 둔다.
 */
export const GRAMMAR_CONNECTION: Record<string, string | null> = {
  // 회화 문형 보충
  "pattern-o-kudasai": "お + 동사 ます형(ます 뺌) + ください / ご + 한자어 명사 + ください",
  "pattern-nakute": "동사 ない형 어간 + なくて / い형용사 어간 + くなくて / 명사·な형용사 + じゃなくて",
  "pattern-tochuu-de": "동사 사전형·ている + 途中で / 명사 + の途中で",
  "pattern-temo-shou-ga-nai": "동사 て형 + もしょうがない / もしかたがない",
  "pattern-ta-tsumori": "동사 た형 + つもり (で / だった)",
  "pattern-sou-ni-naru": "동사 ます형(ます 뺌) + そうになる",
  "pattern-wasureru": "동사 ます형(ます 뺌) + 忘れる",
  "pattern-nai-kana": "동사 ない형 + かな",
  "pattern-to-iu-ka": "보통형 + というか (명사·な형용사는 だ 없이)",
  "pattern-datte": "명사·의문사 + だって",
  "pattern-tteba": "보통형·명령형·て형·명사 + ってば / ったら",
  "pattern-makuru": "동사 ます형(ます 뺌) + まくる",
  "pattern-to-omottara": "보통형 + と思ったら",
  "pattern-janai-desu-ka": "보통형 + じゃないですか (명사·な형용사는 だ 없이)",
  "pattern-you-ni-natte-iru": "동사 사전형·ない형 + ようになっている",
};

// 뜻 풀이(meaningKo)가 「동사 사전형 + 一方だ. 상황이 …」처럼 접속 공식으로 시작하는 카드가 많다.
// 接続 줄이 바로 위에 있으면 같은 공식이 두 번 보이므로, 첫 문장이 공식뿐일 때만 떼어 낸다.
const FORMULA_WORDS =
  /(な형용사는|명사는|い형용사|な형용사|형용사|동사|명사|보통형|사전형|た형|て형|ない형|ます형|ば형|가능형|의지형|가정형|사역형|수동형|현재형|원형|어간|를 뺀 형태|[ぁ-ゖァ-ヺー一-鿿々〜・·、,/+＋()（）→=\s])/g;

export function meaningWithoutFormula(id: string, meaningKo: string): string {
  if (!GRAMMAR_CONNECTION[id]) return meaningKo;
  const m = /^([^]+?)\.\s+([^]+)$/.exec(meaningKo);
  if (!m || !/[+＋]/.test(m[1])) return meaningKo;
  return m[1].replace(FORMULA_WORDS, "") === "" ? m[2] : meaningKo;
}
