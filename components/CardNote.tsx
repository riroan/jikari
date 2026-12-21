"use client";

/**
 * 「내 메모」 — 카드마다 학습자가 직접 쓰는 연상 메모 (lib/memos, 기기 로컬 + 백업 extras).
 *
 * 답을 본 쪽(퀴즈 답 면, 공부 카드 본문 아래)에만 둔다. 메모가 있으면 조용한 블록으로,
 * 없으면 작은 글자 「메모 쓰기」 하나만. 누르면 그 자리에 입력란이 열린다 (모달 없음).
 * 저장 / 취소, 비운 채 저장하면 지운다. Esc = 취소, ⌘/Ctrl+Enter = 저장.
 *
 * `editing` / `onEditingChange`를 주면 열림 상태를 부모가 쥔다 (퀴즈: 쓰는 동안 자동 넘김을 멈추고,
 * "자주 틀리는 카드" 안내에서 바로 연다). 안 주면 스스로 쥔다.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { MEMO_MAX, cleanMemoText, setMemo } from "@/lib/memos";
import { useMemos } from "@/lib/use-memos";

const action =
  "hit-44 inline-flex items-center min-h-[32px] px-1 text-caption break-keep text-[color:var(--fg-faint)] underline decoration-[color:var(--line)] underline-offset-4 hover:text-[color:var(--fg)] transition-colors";

export function CardNote({
  cardKey,
  editing: editingProp,
  onEditingChange,
  className = "",
}: {
  /** `mode:cardId` (lib/srs cardKey) */
  cardKey: string;
  editing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  className?: string;
}) {
  const note = useMemos().get(cardKey) ?? "";
  // 스스로 쥘 때는 어느 카드에서 열었는지 같이 기억 — 카드가 바뀌면 저절로 닫힌다.
  const [openFor, setOpenFor] = useState<string | null>(null);
  const editing = editingProp ?? openFor === cardKey;
  const setEditing = (v: boolean) => {
    setOpenFor(v ? cardKey : null);
    onEditingChange?.(v);
  };
  const [draft, setDraft] = useState("");
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  // false로 시작 — 처음부터 열린 채 붙어도(세션 요약의 「메모」) 채우고 포커스한다.
  const wasEditing = useRef(false);

  // 열릴 때: 지금 메모로 채우고 입력란에 포커스. 닫힐 때: 키보드 사용자를 위해 버튼으로 포커스를 돌린다.
  useEffect(() => {
    if (editing && !wasEditing.current) {
      setDraft(note);
      const el = area.current;
      el?.focus({ preventScroll: true });
      el?.scrollIntoView?.({ block: "nearest" });
      // iOS: 키보드가 올라온 뒤(보이는 높이가 줄어든 뒤) 한 번 더 — 입력란이 키보드에 가리지 않게
      const t = window.setTimeout(() => area.current?.scrollIntoView?.({ block: "nearest" }), 350);
      wasEditing.current = editing;
      return () => window.clearTimeout(t);
    } else if (!editing && wasEditing.current && area.current === null) {
      toggle.current?.focus({ preventScroll: true });
    }
    wasEditing.current = editing;
  }, [editing, note]);

  // 글 길이에 맞춰 입력란 높이를 늘린다 — iOS Safari는 field-sizing을 모른다 (최대 화면 절반)
  useLayoutEffect(() => {
    const el = area.current;
    if (!editing || !el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, window.innerHeight * 0.5)}px`;
  }, [editing, draft]);

  const save = () => {
    setMemo(cardKey, draft);
    setEditing(false);
  };

  if (editing) {
    const left = MEMO_MAX - [...draft].length;
    const willDelete = !!note && !cleanMemoText(draft);
    return (
      <form
        data-testid="card-note"
        className={`flex flex-col gap-1.5 ${className}`}
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label htmlFor={id} className="text-caption tracking-label font-medium text-[color:var(--fg-faint)]">
          내 메모
        </label>
        <textarea
          ref={area}
          id={id}
          lang="ko"
          rows={4}
          maxLength={MEMO_MAX}
          value={draft}
          placeholder="기억할 실마리 (예: 木 위에 日 → 해 뜨는 동쪽)"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // 퀴즈·공부 카드의 Space/Enter/←/→/숫자 단축키가 입력 중에 끼어들지 않게
            e.stopPropagation();
            if (e.key === "Escape") {
              e.preventDefault();
              setEditing(false);
            } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
              e.preventDefault();
              save();
            }
          }}
          // 16px: iOS가 입력란에 포커스할 때 화면을 확대하지 않는 최소 크기
          style={{ fontSize: 16 }}
          className="w-full resize-y min-h-[88px] max-h-[50svh] [field-sizing:content] scroll-mb-[calc(6rem+var(--safe-bottom))] px-3 py-2 leading-relaxed bg-transparent border border-[color:var(--line)] rounded-sm focus:border-[color:var(--fg-soft)] outline-none text-[color:var(--fg)] placeholder:text-[color:var(--fg-faint)]"
        />
        <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
          <span
            aria-live="polite"
            className={`mr-auto text-tiny tabular-nums ${left <= 20 ? "text-[color:var(--accent-korean)]" : "text-[color:var(--fg-faint)]"}`}
          >
            {willDelete ? "비워서 저장하면 지워져요" : `${left}자 남음`}
          </span>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="min-h-[44px] px-3 text-caption text-[color:var(--fg-soft)] hover:text-[color:var(--fg)] transition-colors"
          >
            취소
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-4 text-caption text-[color:var(--fg)] border border-[color:var(--line)] rounded-sm hover:bg-[color:var(--bg-deep)] transition-colors"
          >
            저장
          </button>
        </div>
      </form>
    );
  }

  if (!note) {
    return (
      <div data-testid="card-note" className={`flex ${className}`}>
        {/* -ml-1: px-1 안쪽 여백만큼 당겨 글자가 위 줄들(되돌리기·설명)과 같은 왼쪽 선에 선다 */}
        <button ref={toggle} type="button" onClick={() => setEditing(true)} className={`${action} -ml-1`}>
          메모 쓰기
        </button>
      </div>
    );
  }

  return (
    <div data-testid="card-note" className={`flex flex-col gap-0.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-caption tracking-label font-medium text-[color:var(--fg-faint)]">내 메모</span>
        <button ref={toggle} type="button" onClick={() => setEditing(true)} className={`${action} -mr-1`}>
          메모 고치기
        </button>
      </div>
      <p
        lang="ko"
        className="text-small leading-relaxed whitespace-pre-line break-keep [overflow-wrap:anywhere] text-[color:var(--fg-soft)]"
      >
        {note}
      </p>
    </div>
  );
}
