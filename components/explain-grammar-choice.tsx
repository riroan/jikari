import { baseWordOf } from "@/lib/base-word";
import { explainSentenceChoice } from "@/components/explain-sentence-choice";
import { JpNote } from "@/components/JpNote";
import type { GrammarCard, VocabCard } from "@/lib/types";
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
  /** 문형도 조사도 아닌 단어 선지(とても · すぐ)의 뜻을 찾을 단어 카드 */
  vocab: readonly VocabCard[] = [],
  /** 정답 — 뒤가 같고 앞의 조사만 다른 선지(を言いました ↔ と言いました)면 그 조사를 설명 */
  correct?: string,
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
  // 선지는 후리가나 마크업째로 온다 ({食|た}べてみました) — 찾기는 글자만으로
  const raw = choice;
  choice = plainText(choice);
  const other = lookupPattern(patternIndexFor(all), choice);
  if (other && other.id !== card.id) {
    return (
      <>
        <span lang="ja" style={jp} className="text-[color:var(--fg)]">{other.pattern}</span>
        {" "}· <JpNote text={other.meaningKo} />
      </>
    );
  }
  // 같은 카드의 다른 꼴 (〜やすい / 〜にくい 카드의 やすい, 〜たがる 카드에서 たい 자리의 たがる,
  // 〜てる 카드에서 でる 자리의 てる) — 카드 풀이가 그 구별을 설명한다. 정답을 알 때만
  if (other && correct && plainText(correct) !== choice) {
    return (
      <>
        <span lang="ja" style={jp} className="text-[color:var(--fg)]">{card.pattern}</span>
        {" "}· <JpNote text={card.meaningKo} />
      </>
    );
  }
  const swapped = correct ? swappedParticle(raw, correct) : null;
  if (swapped) return explainParticleChoice(swapped);
  // 문형이 아닌 조사 선지 (〜までに 자리에 まで, 〜から 자리에 ので)
  const particle = explainParticleChoice(choice);
  if (particle) return particle;
  // 핵심만 남은 선지 (ばかりです → 〜たばかり / 〜てばかりいる)
  const near = patternsContaining(patternIndexFor(all), choice).filter((p) => p.id !== card.id);
  if (!near.length) return explainWordChoice(vocab, choice) ?? explainConjugated(vocab, raw, choice) ?? explainEnding(choice);
  return (
    <>
      {near.map((p, i) => (
        <span key={p.id}>
          {i > 0 && " / "}
          <span lang="ja" style={jp} className="text-[color:var(--fg)]">{p.pattern}</span>
          {" "}· <JpNote text={p.meaningKo} />
        </span>
      ))}
    </>
  );
}

const byWordCache = new WeakMap<readonly VocabCard[], Map<string, VocabCard>>();
function byWordFor(vocab: readonly VocabCard[]): Map<string, VocabCard> {
  let m = byWordCache.get(vocab);
  if (!m) {
    m = new Map(vocab.map((v) => [v.word, v]));
    byWordCache.set(vocab, m);
  }
  return m;
}

/**
 * 같은 동사의 다른 활용형 선지 (〜(よ)う 자리에 帰った·帰ってる) — 원형과 꼴을 보여 준다
 * (「帰る かえる · 돌아가다 · 과거형」). 짧은 가나 조각(し·かも)은 단어로 잘못 잡히니 3자 이상만.
 */
function explainConjugated(vocab: readonly VocabCard[], raw: string, choice: string): React.ReactNode | null {
  if (choice.length < 3) return null;
  const byWord = byWordFor(vocab);
  return baseWordOf(choice, vocab, byWord)?.label ? explainSentenceChoice(vocab, byWord, raw) : null;
}

const plainText = (s: string) => s.replace(/\{([^|}]*)\|[^}]*\}/g, "$1");

/** 정답과 뒤 두 글자 이상이 같고 남는 앞부분이 양쪽 다 조사 하나면 고른 쪽 조사 (を言いました vs と言いました → を). */
function swappedParticle(choice: string, correct: string): string | null {
  const a = plainText(choice);
  const b = plainText(correct);
  let k = 0;
  while (k < a.length && k < b.length && a[a.length - 1 - k] === b[b.length - 1 - k]) k++;
  const head = a.slice(0, a.length - k);
  // 정답 쪽 앞부분도 조사여야 한다 (ようだ vs そうだ의 よ는 조사가 아니다)
  return k >= 2 && head && PARTICLE_INFO[head] && PARTICLE_INFO[b.slice(0, b.length - k)] ? head : null;
}

/**
 * 단어 그대로인 선지: 표기가 같거나, 세 글자 이상 가나 표기가 같은 활용 없는 단어
 * (すこし → 少し). やすい·て 같은 짧은/활용 가나는 문형 조각이라 건드리지 않는다.
 */
function explainWordChoice(vocab: readonly VocabCard[], choice: string): React.ReactNode | null {
  // 명사 + だ·です (場合です → 場合)
  const bare = choice.replace(/(?:です|でした|だった|だ)$/, "");
  if (bare !== choice && bare) {
    const n = vocab.find((c) => c.word === bare && (c.verbGroup ?? "not_verb") === "not_verb" && (c.adjGroup ?? "not_adj") === "not_adj");
    if (n) return explainWordChoice(vocab, bare);
  }
  const v =
    vocab.find((c) => c.word === choice) ??
    (choice.length >= 2
      ? vocab.find(
          (c) =>
            c.reading === choice &&
            (c.verbGroup ?? "not_verb") === "not_verb" &&
            (c.adjGroup ?? "not_adj") === "not_adj",
        )
      : undefined);
  if (!v) return null;
  return (
    <>
      <span lang="ja" style={{ fontFamily: "var(--font-jp-serif)" }} className="text-[color:var(--fg)]">
        {v.word}
      </span>
      {v.word !== v.reading && (
        <span lang="ja" style={jp} className="ml-1 text-[color:var(--fg-faint)]">{v.reading}</span>
      )}{" "}
      · {v.koreanMeanings[0]}
    </>
  );
}

/** 문형 사전에 없는 정중 활용 어미 (しかりました · 来ませんでした) — 긴 것부터 끝 맞춤. */
const ENDINGS: readonly [string, string][] = [
  ["ませんでしたか", "정중 과거 부정 의문 (~하지 않았습니까?)"],
  ["ませんでした", "정중 과거 부정 (~하지 않았습니다)"],
  ["ましたか", "정중 과거 의문 (~했습니까?)"],
  ["ましょう", "정중 권유 (~합시다)"],
  ["ました", "정중 과거 (~했습니다)"],
  ["ません", "정중 부정 (~하지 않습니다)"],
  ["でしょうか", "정중한 추측 의문 (~일까요?)"],
  ["でしたか", "です의 과거 의문 (~였습니까?)"],
  ["でした", "です의 과거 (~였습니다)"],
  ["ですか", "정중 의문 (~입니까?)"],
];

/** 문형 카드가 없는 조각 선지 — 통째로 맞을 때만. */
const FRAGMENTS: Record<string, string> = {
  ことだ: "~해야 한다 (충고)",
  ことです: "~해야 합니다 (충고)",
  ばかりか: "~뿐만 아니라",
  ほどだ: "~할 정도다",
  なので: "~이라서 (명사·な형용사 + 이유)",
  たので: "~해서 (과거 + 이유)",
  ことがない: "~한 적이 없다 (〜たことがない)",
  のを: "~하는 것을 (好き·上手·苦手 앞에서는 「のが」)",
  ない: "부정 (~하지 않다)",
  みたいに: "~처럼 (〜みたい의 부사형)",
  に比べて: "~에 비해 (비교의 기준)",
  わけない: "~일 리 없다 (〜わけがない의 회화형)",
  など: "~등 (예를 들 때)",
  ものだ: "~하는 법이다 (당연한 일·충고)",
  つもりはない: "~할 생각은 없다",
  ことができない: "~할 수 없다 (〜ことができる의 부정)",
  とすれば: "~라고 한다면 (가정)",
  に関して: "~에 관해서 (주제)",
  たくて: "~하고 싶어서 (〜たい의 て형)",
  ちょうど: "딱·마침 (시각·양이 꼭 맞음)",
  たまに: "가끔",
  // 경어: 누구의 행동인지가 갈린다
  おっしゃいます: "言う의 존경어 (상대의 말 — 내 말은 申します)",
  召し上がります: "食べる·飲む의 존경어 (상대의 행동에만)",
  お出かけします: "お〜する 겸양 (내 행동 — 상대의 행동은 お〜になる)",
  お出かけいたします: "お〜いたす 겸양 (내 행동 — 상대의 행동은 お〜になる)",
  お待ちし: "お〜する 겸양의 어간 (부탁은 「お待ちください」)",
  待ち: "ます형 어간만 (부탁은 「お待ちください」·「待ってください」)",
  待たれ: "れる형 어간 (〜ください와 이어지지 않음)",
  お持ちください: "お〜ください 정중한 부탁 (상대에게 시키는 말)",
  ご案内ください: "ご〜ください 정중한 부탁 (상대에게 시키는 말)",
  お知らせください: "お〜ください 정중한 부탁 (상대에게 시키는 말)",
  させてもらわれます: "없는 꼴 (もらう에 존경·수동을 붙이지 않음)",
  せてさしあげます: "~하게 해 드린다 (내가 허락해 주는 쪽)",
  せてくださいます: "~하게 해 주신다 (주어가 상대)",
  ごろ: "~쯤 (시각·때)",
  はずで: "〜はずだ: 당연히 ~일 것 (보통형에 붙음)",
  のに使った: "〜のに(용도): ~하는 데 씀 (사전형에 붙음)",
  のに使う: "〜のに(용도): ~하는 데 씀 (사전형에 붙음)",
  とは限らず: "〜とは限らない: 꼭 ~인 것은 아님",
  とは限らなかった: "〜とは限らない: 꼭 ~인 것은 아님 (과거)",
  くらいで: "〜くらい: ~할 만큼 (정도)",
  くらいだった: "〜くらい: ~할 만큼 (정도)",
  べきで: "〜べきだ: 마땅히 ~해야 함 (사전형에 붙음)",
  ようがなく: "〜ようがない: ~할 방법이 없음 (ます형 어간에 붙음)",
  合い: "〜合う: 서로 ~함 (명사형)",
  出し: "〜出す: 갑자기 ~하기 시작함 (명사형)",
  切り: "〜切る: 끝까지 다 함 (명사형)",
  ぎみ: "〜気味: 좀 ~한 기운 (風邪気味)",
  ことにいる: "없는 꼴 (습관은 「〜ことにしている」)",
  わけにする: "없는 꼴 (「〜わけではない」·「〜わけにはいかない」와 헷갈리기 쉬움)",
  入れなくて: "〜なくて: ~하지 않아서 (이유) — '~하지 않고'는 「〜ないで」",
  ようにいます: "없는 꼴 (습관 노력은 「〜ようにしています」)",
  行ったことがいます: "없는 꼴 (경험은 「〜たことがあります」 — いる가 아님)",
  食べたことがいます: "없는 꼴 (경험은 「〜たことがあります」 — いる가 아님)",
  行ってほうがいいです: "없는 꼴 (조언은 た형 + ほうがいい)",
  勉強してほうがいいです: "없는 꼴 (조언은 た형 + ほうがいい)",
  飲まなくほうがいいです: "없는 꼴 (부정 조언은 「〜ないほうがいい」)",
  あるかもしれる: "없는 꼴 (「〜かもしれない」는 항상 부정형)",
  ことにいます: "없는 꼴 (습관은 「〜ことにしています」)",
  ないほしいです: "없는 꼴 (「〜てほしい」 또는 「〜ないでほしい」)",
  撮ってはいい: "없는 꼴 (허락은 「〜てもいい」, 금지는 「〜てはいけない」)",
  話してはいい: "없는 꼴 (허락은 「〜てもいい」, 금지는 「〜てはいけない」)",
  ついてはいい: "없는 꼴 (허락은 「〜てもいい」, 금지는 「〜てはいけない」)",
  守らなくてはいい: "없는 꼴 (「〜なくてもいい」 또는 「〜なくてはいけない」)",
  ことでできる: "없는 꼴 (가능은 「〜ことができる」)",
  ことでできます: "없는 꼴 (가능은 「〜ことができます」)",
  ことにできる: "없는 꼴 (가능은 「〜ことができる」)",
  ことをなる: "없는 꼴 (「〜ことになる」: ~하게 되다)",
  ことをなります: "없는 꼴 (「〜ことになります」: ~하게 됩니다)",
  飲まないければならない: "없는 꼴 (ない의 い를 떼고 「〜なければならない」)",
  飲まなければなる: "없는 꼴 (의무는 「〜なければならない」)",
  開けてもいく: "없는 꼴 (허락은 「〜てもいい」)",
  開けたいほうがいい: "없는 꼴 (조언은 「〜たほうがいい」)",
  待ったください: "없는 꼴 (부탁은 て형 + ください)",
  言ったください: "없는 꼴 (부탁은 て형 + ください)",
  書いたください: "없는 꼴 (부탁은 て형 + ください)",
  食べたいる: "없는 꼴 (진행은 て형 + いる)",
  なでしょう: "없는 꼴 (な형용사는 어간 + でしょう)",
  ますしょうか: "없는 꼴 (권유는 ます형 어간 + ましょうか)",
  前で: "で는 장소 (때는 「〜前に」·「〜後で」)",
  いければ: "없는 꼴 (い형용사 가정은 い를 떼고 「〜ければ」)",
  いたら: "없는 꼴 (い형용사는 「〜かったら」)",
  ぐば: "없는 꼴 (가정은 う단을 え단으로: 急ぐ → 急げば)",
  いでいる: "〜ている: ~하고 있다 (조건이 아님)",
  ぎながら: "〜ながら: ~하면서 (동시 동작)",
  降ったり: "〜たり는 「〜たり〜たりする」로 짝을 지어 씀",
  着きながら: "〜ながら: ~하면서 (순간 동작인 着く와 어울리지 않음)",
  知るまで: "〜まで: ~할 때까지 (뒤에 です가 바로 오지 않음)",
  降るまで: "〜まで: ~할 때까지 (조건은 「〜たら」)",
  着くまで: "〜まで: ~할 때까지 (도착한 뒤의 일은 「〜たら」)",
  言えば: "〜ば: ~하면 (조건 — 뒤 문장과 이어지지 않음)",
  帰ろうとする: "〜ようとする: ~하려고 함 (허가는 「〜てもいい」)",
  雪がほしい: "〜がほしい: 갖고 싶음 (추측은 「〜かもしれない」)",
  場合の: "〜場合: ~할 경우 (명사가 뒤따라야 함)",
  ことに: "〜ことにする: 결정 (말을 전할 땐 「〜ように言う」)",
  ことだった: "〜ことだ: 충고 (~할 뻔은 「〜ところだった」)",
  とする: "〜ようとする 그대로는 뒤와 못 이음 (「〜ても」·「〜ている」 꼴로)",
  みすぎます: "〜すぎる: 너무 ~함",
  りすぎます: "〜すぎる: 너무 ~함",
  させ: "사역형: ~하게 하다",
  れる: "수동·가능형",
  き: "〜てくる: 가져오다 (나가는 사람은 「〜ていく」)",
  あり: "〜てある: 놓여 있는 상태 (명령으로 쓰지 않음)",
  いく: "〜ていく: ~해 가다 (금방 돌아오면 「〜てくる」)",
  ある: "〜てある: 누가 해 둔 상태",
  いる: "〜ている: 진행·상태",
  しながらします: "〜たり는 「〜たり〜たりする」로 짝을 지어 씀",
  してからします: "〜たり는 「〜たり〜たりする」로 짝을 지어 씀",
  ようがなかった: "〜ようがない: 방법이 없음 (ます형 어간에 붙음)",
  ないことはなかった: "〜ないことはない: ~못 할 것도 없음 (부정형에 붙음)",
  からいない: "없는 꼴 (「〜てばかりいる」: ~만 하고 있다)",
  みない: "없는 꼴 (「〜てばかりいる」: ~만 하고 있다)",
  おかない: "〜ておく: 미리 해 두다 (「〜てばかりいる」와 다름)",
  向き: "~에 알맞음 (子ども向き)",
  いても: "〜ても: ~해도 (뒤에 부탁이 오면 「〜たら」)",
  くのに: "〜のに: ~인데도 (기대와 다른 결과)",
  たらなぜ: "없는 꼴 (권유는 「〜たらどう」)",
  め: "~째 (순서)",
  ところに: "~하는 참에 (뒤에 이어질 말이 필요)",
  くと: "〜と 뒤에는 부탁·의지가 못 옴 (부탁은 「〜たら」)",
  いただかない: "いただく의 부정 (부탁은 가능형 「いただけない」)",
  さしあげない: "さしあげる의 부정 (내가 드리는 쪽)",
  ないまで: "없는 꼴",
  なくと: "없는 꼴 (「〜ないと」)",
  てもどう: "없는 꼴 (권유는 「〜たらどう」)",
  てどう: "없는 꼴 (권유는 「〜たらどう」)",
  るのにどう: "없는 꼴 (권유는 「〜たらどう」)",
  ないどう: "없는 꼴 (권유는 「〜たらどう」)",
  たのにどう: "없는 꼴 (권유는 「〜たらどう」)",
  たからどう: "없는 꼴 (권유는 「〜たらどう」)",
  させれた: "없는 꼴 (사역수동은 「〜させられる」, 1그룹 줄임은 「〜される」)",
  さられた: "없는 꼴 (사역수동은 「〜させられる」, 1그룹 줄임은 「〜される」)",
  さされた: "없는 꼴 (사역수동은 「〜させられる」, 1그룹 줄임은 「〜される」)",
  せされた: "없는 꼴 (사역수동은 「〜させられる」, 1그룹 줄임은 「〜される」)",
  らされた: "없는 꼴 (사역수동은 「〜させられる」, 1그룹 줄임은 「〜される」)",
  させれる: "없는 꼴 (사역수동은 「〜させられる」, 1그룹 줄임은 「〜される」)",
  せられる: "없는 꼴 (사역수동은 「〜させられる」, 1그룹 줄임은 「〜される」)",
  ては構わない: "없는 꼴 (허락은 「〜ても構わない」)",
  ても構う: "없는 꼴 (構う는 부정으로만: 「構わない」)",
  ても構いますか: "없는 꼴 (물을 때는 「構いませんか」)",
};

function explainEnding(choice: string): React.ReactNode | null {
  if (FRAGMENTS[choice]) {
    return (
      <>
        <span lang="ja" style={jp} className="text-[color:var(--fg)]">〜{choice}</span> · {FRAGMENTS[choice]}
      </>
    );
  }
  const hit = ENDINGS.find(([e]) => choice.endsWith(e));
  if (!hit) return null;
  return (
    <>
      <span lang="ja" style={jp} className="text-[color:var(--fg)]">〜{hit[0]}</span> · {hit[1]}
    </>
  );
}
