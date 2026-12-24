"use client";

import { useEffect, useRef, useState } from "react";
import { NextButton } from "@/components/NextButton";
import { AnswerFeedback } from "./AnswerFeedback";
import { RubyText } from "./Furigana";
import { SpeakButton } from "./SpeakButton";
import { TypingInput } from "./TypingInput";
import { UndoMisTap } from "./UndoMisTap";
import { CardNote } from "./CardNote";
import { checkDictation, type DictationResult } from "@/lib/dictation";

/** 받아쓰기 한 문제: 들은 말을 입력(가나·한자 모두 인정) → 맞춤/틀린 글자 → 후리가나 + 뜻. */
export function DictationCard({
  item,
  reading,
  prompt,
  memoKey,
  onResolved,
}: {
  /** 후리가나 마크업과 한국어 뜻 (표현·문장·단어 공용). */
  item: { markup: string; ko: string };
  reading: string;
  prompt: React.ReactNode;
  /** 「내 메모」 cardKey (`mode:cardId`) — 정답을 연 뒤에만 보인다. */
  memoKey?: string;
  onResolved: (ok: boolean) => void;
}) {
  const [answer, setAnswer] = useState<{ input: string; res: DictationResult } | null>(null);
  const res = answer?.res;
  const [hinted, setHinted] = useState(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  // 제출 후 입력창이 disabled 되며 포커스가 body로 빠지므로 다음 버튼으로 옮긴다 (Enter로 진행).
  useEffect(() => {
    if (answer) nextRef.current?.focus();
  }, [answer]);
  return (
    <div className="flex flex-col gap-6">
      {prompt}
      {/* 틀리면 아래에 「입력: …」이 나오므로 칸은 숨긴다 */}
      <div hidden={!!res && !res.correct}>
        <TypingInput
          ariaLabel="들은 말 입력"
          lang="ja"
          disabled={!!answer}
          onSubmit={(input) => setAnswer({ input, res: checkDictation(input, reading, item.markup) })}
          hintAnswer={reading}
          onHintUsed={() => setHinted(true)}
        />
      </div>
      <div role="status">
        {res && <AnswerFeedback correct={res.correct} />}
      </div>
      {answer && res && (
        <div className="flex flex-col gap-4 pt-4 border-t border-[color:var(--line)]">
          {!res.correct && (
            <div className="flex flex-col gap-1 text-caption text-[color:var(--fg-faint)]">
              <div>
                입력:{" "}
                <span className="text-[color:var(--accent-korean)]" lang="ja" style={{ fontFamily: "var(--font-jp-sans)" }}>
                  {answer.input}
                </span>
              </div>
              <div
                className="text-h2 leading-tight"
                lang="ja"
                style={{ fontFamily: "var(--font-jp-sans)", color: "var(--fg)" }}
              >
                <span className="sr-only">
                  정답 {reading}, 틀린 글자: {[...reading].filter((_, i) => !res.diff[i]?.ok).join(" ") || "없음"}
                </span>
                {[...reading].map((ch, i) => (
                  <span
                    key={i}
                    aria-hidden="true"
                    style={
                      res.diff[i]?.ok
                        ? undefined
                        : { color: "var(--accent-korean)", textDecoration: "underline", textUnderlineOffset: 6 }
                    }
                  >
                    {ch}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div>
            <div
              className="text-h2 leading-[1.8] font-medium"
              lang="ja"
              style={{ fontFamily: "var(--font-jp-serif)", color: "var(--fg)" }}
            >
              <RubyText text={item.markup} />
            </div>
            <div className="text-body text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]" style={{ fontFamily: "var(--font-kr-sans)" }}>
              {item.ko}
            </div>
          </div>
          <div className="flex items-center justify-between gap-1">
            <SpeakButton text={item.markup} slow />
            <NextButton ref={nextRef} onClick={() => onResolved(res.correct && !hinted)} />
          </div>
          {/* 틀린 받아쓰기 되돌리기 — 기록은 「다음 →」(onResolved) 때만이라 되돌릴 것이 없다. hinted는 유지.
              버튼 줄 아래에 둔다 (한 줄에 넣으면 좁은 화면·큰 글자에서 「다음 →」이 접힌다). */}
          <div className="flex flex-wrap items-center gap-x-6">
            {!res.correct && <UndoMisTap onUndo={() => setAnswer(null)} />}
            {memoKey && <CardNote cardKey={memoKey} />}
          </div>
        </div>
      )}
    </div>
  );
}
