"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ModePageShell } from "@/components/ModePageShell";
import { RubyText } from "@/components/Furigana";
import { useVocabExamples } from "@/lib/use-vocab-examples";
import { KanjiStrokes } from "@/components/KanjiStrokes";
import { SpeakButton } from "@/components/SpeakButton";
import { useCardsStore } from "@/lib/cards-store";
import { CardNote } from "@/components/CardNote";
import { useStore } from "@/lib/store";
import { isResting, parseCardKey } from "@/lib/srs";
import { loadReviewLog } from "@/lib/review-log";
import { cardStatusParts, missCounts } from "@/lib/card-status";
import { useMemos } from "@/lib/use-memos";
import type { LearningState } from "@/lib/types";
import { useLocalPref } from "@/lib/use-local-pref";
import { SUBJECT_LABEL, buildIndex, dissect, search, type SearchEntry, type SearchSource } from "@/lib/search";

const PAGE = 30;

/** 최근 검색어: 결과를 펼쳐 본 검색만 남긴다 (기기에만, 최대 RECENT_CAP개). */
const RECENT_KEY = "jikari-search-recent";
const RECENT_CAP = 8;
const isRecentJson = (raw: string): raw is string => {
  try {
    return Array.isArray(JSON.parse(raw));
  } catch {
    return false;
  }
};
const parseRecent = (raw: string): string[] =>
  (JSON.parse(raw) as unknown[])
    .filter((x): x is string => typeof x === "string" && x.length <= 40)
    .slice(0, RECENT_CAP);

let cache: { src: SearchSource; idx: SearchEntry[] } | null = null;
function cachedIndex(src: SearchSource) {
  const c = cache;
  if (!c || (Object.keys(src) as (keyof SearchSource)[]).some((k) => c.src[k] !== src[k])) {
    cache = { src, idx: buildIndex(src) };
  }
  return cache!.idx;
}

export default function SearchPage() {
  // useSearchParams는 Suspense 경계 안에서만 (정적 프리렌더 대응)
  return (
    <Suspense fallback={null}>
      <SearchPageInner />
    </Suspense>
  );
}

function SearchPageInner() {
  const kanji = useCardsStore((s) => s.kanji);
  const vocab = useCardsStore((s) => s.vocab);
  const sentences = useCardsStore((s) => s.sentences);
  const expressions = useCardsStore((s) => s.expressions);
  const grammar = useCardsStore((s) => s.grammar);
  const index = useMemo(
    () => cachedIndex({ kanji, vocab, sentences, expressions, grammar }),
    [kanji, vocab, sentences, expressions, grammar],
  );

  // ?q=… 로 들어오면 그 검색어로 시작 (한자 공부의 "같은 부품" 링크 등)
  const initialQ = useSearchParams().get("q") ?? "";
  const [input, setInput] = useState(initialQ);
  const [query, setQuery] = useState(initialQ);
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  // 한자 한 글자로 들어오면 (진도 격자·같은 부품 링크) 그 한자 줄을 펼친 채 보여 준다. 사용자가 접거나 다른 줄을 열면 끝.
  const [autoKanji, setAutoKanji] = useState(() => /^\p{Script=Han}$/u.test(initialQ.trim()));
  // useLocalPref: 서버 렌더에선 빈 목록, 마운트 뒤 기기 값 (hydration 불일치 없음).
  const [recentRaw, setRecentRaw] = useLocalPref<string>(RECENT_KEY, "[]", isRecentJson);
  const recent = useMemo(() => parseRecent(recentRaw), [recentRaw]);
  const remember = (q: string) => {
    const t = q.trim();
    if (!t) return;
    setRecentRaw(JSON.stringify([t, ...recent.filter((x) => x !== t)].slice(0, RECENT_CAP)));
  };

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(input);
      setLimit(PAGE);
      setOpen(null);
    }, 150);
    return () => clearTimeout(t);
  }, [input]);

  const { hits, total } = useMemo(() => search(index, query, limit), [index, query, limit]);
  // 통째로 맞는 카드가 없으면 (메뉴·메시지에서 옮긴 문장) 그 안에 든 단어·문형·한자로 나눠 보여 준다
  const parts = useMemo(() => (total === 0 ? dissect(index, query) : []), [index, query, total]);
  // 카드 브라우저: 줄마다 복습 단계·다음 복습·틀린 횟수. 복습 기록은 페이지에 들어올 때 한 번만 읽는다.
  const learningStates = useStore((s) => s.learningStates);
  const [now] = useState(() => Date.now());
  const misses = useMemo(() => missCounts(loadReviewLog()), []);
  const trimmed = query.trim();

  const first = hits[0];
  const shownOpen =
    open ??
    (autoKanji && query === initialQ && first?.subject === "kanji" && first.speak === initialQ.trim() ? first.key : null);
  return (
    <ModePageShell title="検索">
      <input
        type="search"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="일본어 · 로마자 · 한국어"
        aria-label="카드 검색"
        enterKeyHint="search"
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        className="w-full min-h-[44px] bg-transparent border-0 border-b border-[color:var(--line)] focus:border-[color:var(--fg-soft)] outline-none text-[17px] text-[color:var(--fg)] placeholder:text-[color:var(--fg-faint)] py-2"
      />
      {!trimmed && (
        <div className="pt-3">
          {recent.length > 0 && (
            <p className="text-tiny tracking-label text-[color:var(--fg-faint)]">최근</p>
          )}
          <div className="flex flex-wrap gap-x-5">
            {(recent.length > 0 ? recent : ["たべる", "taberu", "먹다"]).map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setInput(ex)}
                className="min-h-[44px] min-w-[44px] max-w-full truncate text-meta text-[color:var(--fg-soft)] border-b border-[color:var(--line)] hover:text-[color:var(--fg)]"
              >
                {ex}
              </button>
            ))}
          </div>
          <p className="mt-4 text-caption leading-relaxed text-[color:var(--fg-faint)] break-keep [overflow-wrap:anywhere]">
            일본어 문장을 붙여 넣으면 안에 든 단어와 문형을 찾아 줘요.
          </p>
        </div>
      )}
      <div aria-live="polite" className="mt-3 text-caption text-[color:var(--fg-faint)] min-h-[1.25rem]">
        {trimmed && total > 0 && `${total}개`}
        {trimmed && parts.length > 0 && "똑같은 카드는 없어서, 안에 든 말을 찾았어요"}
      </div>
      {trimmed && total === 0 && parts.length === 0 && (
        <p className="pt-12 text-center text-[color:var(--fg-faint)] text-caption leading-relaxed">
          찾는 카드가 없어요.
          <br />
          다른 철자나 한국어 뜻으로 검색해 보세요.
        </p>
      )}
      <ul>
        {(total > 0 ? hits : parts).map((h) => (
          <Row
            key={h.key}
            e={h}
            state={learningStates[h.srsKey ?? h.key]}
            misses={misses.get(h.srsKey ?? h.key) ?? 0}
            now={now}
            open={shownOpen === h.key}
            onToggle={() => {
              if (shownOpen !== h.key) remember(trimmed);
              setAutoKanji(false);
              setOpen(shownOpen === h.key ? null : h.key);
            }}
          />
        ))}
      </ul>
      {total > hits.length && (
        <button
          type="button"
          onClick={() => setLimit((l) => l + PAGE)}
          className="w-full min-h-[44px] mt-2 text-caption tracking-wider text-[color:var(--fg-soft)] hover:text-[color:var(--fg)]"
        >
          더 보기 ({total - hits.length})
        </button>
      )}
    </ModePageShell>
  );
}

function Row({
  e,
  state,
  misses,
  now,
  open,
  onToggle,
}: {
  e: SearchEntry;
  state: LearningState | undefined;
  misses: number;
  now: number;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <li className="border-b border-[color:var(--line)]">
      <div className="flex items-start">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex-1 min-w-0 text-left py-3 pr-2"
        >
          <RubyText
            text={e.ruby}
            className="block text-[20px] leading-[1.9] text-[color:var(--fg)] break-words"
          />
          <span className="block text-meta text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{e.ko}</span>
          <span className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[color:var(--fg-faint)]">
            <span className="text-[11px] tracking-wider" style={{ fontFamily: "var(--font-jp-serif)" }}>
              {SUBJECT_LABEL[e.subject]}
            </span>
            <span className="text-tiny tabular-nums break-keep [overflow-wrap:anywhere]">
              {cardStatusParts(state, now, misses).join(" · ")}
            </span>
          </span>
          {open && e.extra.length > 0 && (
            <span className="block mt-2 space-y-1 text-caption text-[color:var(--fg-soft)]">
              {e.extra.map((l, i) => (
                <span key={i} lang="ja" className="block break-words">
                  {l}
                </span>
              ))}
            </span>
          )}
        </button>
        <SpeakButton text={e.speak} />
      </div>
      {/* 버튼 안에 버튼을 넣을 수 없어 펼친 행 아래에 따로 둔다 */}
      {open && <CardActions srsKey={e.srsKey ?? e.key} state={state} now={now} />}
      {open && e.subject === "kanji" && (
        <div className="pb-3">
          <KanjiStrokes kanji={e.ruby} />
        </div>
      )}
      {open && e.subject === "vocab" && <VocabExamples id={e.key.slice("vocab:".length)} />}
    </li>
  );
}

const action =
  "hit-44 inline-flex items-center min-h-[32px] px-1 text-caption break-keep text-[color:var(--fg-faint)] underline decoration-[color:var(--line)] underline-offset-4 hover:text-[color:var(--fg)] transition-colors";

/**
 * 펼친 행의 조용한 동작: 「이미 알아요」(markKnown — 5단계, 180일 쉼) 또는 쉬는 카드면 「다시 보기」
 * (reviewAgain — 오늘 복습, 3단계), 그리고 「메모」(공부·퀴즈와 같은 CardNote를 그 자리에서 연다).
 */
function CardActions({ srsKey, state, now }: { srsKey: string; state: LearningState | undefined; now: number }) {
  const markKnown = useStore((s) => s.markKnown);
  const reviewAgain = useStore((s) => s.reviewAgain);
  const hasNote = useMemos().has(srsKey);
  const [editing, setEditing] = useState(false);
  const memoBtn = useRef<HTMLButtonElement>(null);
  const { mode, cardId } = parseCardKey(srsKey);
  const resting = isResting(state, now);
  return (
    <div className="pb-3 flex flex-col gap-2">
      <div className="-ml-1 flex flex-wrap items-center gap-x-5 gap-y-1">
        {resting ? (
          <button type="button" onClick={() => reviewAgain(mode, cardId)} className={action}>
            다시 보기
          </button>
        ) : (
          <button type="button" onClick={() => markKnown(mode, cardId)} className={action}>
            이미 알아요
          </button>
        )}
        {!hasNote && !editing && (
          <button ref={memoBtn} type="button" onClick={() => setEditing(true)} className={action}>
            메모
          </button>
        )}
      </div>
      {(hasNote || editing) && (
        <CardNote
          cardKey={srsKey}
          editing={editing}
          onEditingChange={(v) => {
            setEditing(v);
            // 비운 채 닫으면 입력란이 사라지니 「메모」 버튼으로 포커스를 돌린다
            if (!v) requestAnimationFrame(() => memoBtn.current?.focus({ preventScroll: true }));
          }}
        />
      )}
    </div>
  );
}

/** 펼친 단어 행: 이 단어가 쓰인 예문 둘 (문장·표현 카드에서). */
function VocabExamples({ id }: { id: string }) {
  const card = useCardsStore((s) => s.vocabById.get(id));
  const examples = useVocabExamples(card);
  if (examples.length === 0) return null;
  return (
    <ul className="pb-3 flex flex-col gap-2">
      {examples.map((ex, i) => (
        <li key={`${ex.plain}:${i}`} className="flex items-center gap-2">
          <div className="flex-1 min-w-0 flex flex-col">
            <span style={{ fontFamily: "var(--font-jp-sans)" }}>
              <RubyText text={ex.ruby} className="text-body leading-loose text-[color:var(--fg)]" />
            </span>
            <span className="text-caption text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">{ex.ko}</span>
          </div>
          <SpeakButton text={ex.plain} />
        </li>
      ))}
    </ul>
  );
}
