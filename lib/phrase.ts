import { inflectionsOf } from "./inflect";
import type { VocabCard } from "./types";

/**
 * 연어·관용구 카드(薬を飲む, 気が合う, 耳が痛い)인가. 단어 카드로 외우되, 활용 연습에서는
 * 뺀다 — 飲む와 똑같은 활용을 한 번 더 묻는 셈이다. 퀴즈 보기도 구끼리 섞는다.
 * 立ち上がる·召し上がる처럼 오쿠리가나의 が·に는 걸리지 않게, が·に 뒤에는 새 말이 와야 한다.
 */
const PHRASE = /.を.|.[がに](?=.*[一-鿿])|.[がに](?:する|なる|つく|かかる|できる|ない|いい|いっぱい)/;

/** 조사로는 못 알아보는 것 */
const MORE = new Set(["言うまでもない", "猫の手も借りたい", "一息つく", "白黒つける"]);

export function isPhrase(word: string): boolean {
  return MORE.has(word) || PHRASE.test(word);
}

/** 글자 그대로도 흔히 쓰는 관용구 — 큰 소리에 耳が痛い를 "듣기 거북하다"로 풀면 틀린다 */
const LITERAL_TOO = new Set(["耳が痛い", "手が空く", "目が回る", "首になる", "足を洗う"]);

type Split = { card: VocabCard; head: string; tails: string[] };
const splitCache = new WeakMap<readonly VocabCard[], Split[]>();

/** 薬を飲む → 머리 薬を + 꼬리 飲む·飲んで·飲んだ… (긴 꼴 먼저) */
function splitsOf(vocab: readonly VocabCard[]): Split[] {
  let out = splitCache.get(vocab);
  if (out) return out;
  out = vocab.flatMap((card) => {
    const m = isPhrase(card.word) && !LITERAL_TOO.has(card.word) && card.word.match(/^(.+?[をがに])(.+)$/);
    if (!m) return [];
    const forms = [card.word, ...inflectionsOf(card).map((i) => i.surface)];
    // 磨きましょう·譲りたい까지 — ます형은 어간으로 본다
    const tails = [...forms, ...forms.filter((s) => s.endsWith("ます")).map((s) => s.slice(0, -2))]
      .filter((s) => s.startsWith(m[1]))
      .map((s) => s.slice(m[1].length))
      .sort((a, b) => b.length - a.length);
    return [{ card, head: m[1], tails }];
  });
  splitCache.set(vocab, out);
  return out;
}

/** 머리와 꼬리 사이에 끼어도 되는 글자 수 (電話を＜すぐ＞切った) */
const GAP = 4;

/**
 * 빈칸을 채운 문장에서, 빈칸이 걸린 연어·관용구 카드 (シャワーを＿＿＿ → シャワーを浴びる).
 * 단어 하나의 뜻(浴びる 뒤집어쓰다)만으로는 모르는 덩어리의 뜻을 해설에 함께 보여 준다.
 */
export function phraseInSentence(sentence: string, blank: string, vocab: readonly VocabCard[]): VocabCard | null {
  const at = sentence.search(/＿+/);
  if (at < 0) return null;
  const text = sentence.replace(/＿+/, blank);
  const end = at + blank.length;
  let best: { card: VocabCard; len: number } | null = null;
  for (const { card, head, tails } of splitsOf(vocab)) {
    for (let h = text.indexOf(head); h >= 0; h = text.indexOf(head, h + 1)) {
      // 合格率が ≠ 率が, 吐き気が ≠ 気が — 빈칸이 거기서 시작하면 새 말이다 (時々＿＿＿を抜く)
      if (h > 0 && h !== at && ((/[一-鿿々]/.test(head[0]) && /[一-鿿々]/.test(text[h - 1])) || (head[0] === "気" && text[h - 1] === "き"))) continue;
      if (h !== at && at < h && end > h) continue;
      const from = h + head.length;
      for (const tail of tails) {
        const t = text.indexOf(tail, from);
        if (t < 0 || t - from > GAP || /[、。をがに]/.test(text.slice(from, t))) continue;
        const touches = (at < from && end > h) || (at < t + tail.length && end > t);
        const len = head.length + tail.length;
        if (touches && (!best || len > best.len)) best = { card, len };
        break;
      }
    }
  }
  return best?.card ?? null;
}
