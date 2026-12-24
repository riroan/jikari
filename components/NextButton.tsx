import type { Ref } from "react";

/** 조용한 글자 버튼 — 되돌리기·메모·이미 알아요처럼 주 버튼 곁의 부차 동작은 모두 이 모양. */
export const QUIET_LINK =
  "inline-flex items-center min-h-[44px] text-caption break-keep text-[color:var(--fg-faint)] underline decoration-[color:var(--line)] underline-offset-4 hover:text-[color:var(--fg)] transition-colors";

/**
 * 답한 뒤의 「다음 →」. 이 순간 할 일은 이것 하나라 모든 연습 카드에서 채운 버튼으로 둔다
 * (공부 카드의 「알고있음」과 같은 모양).
 */
export function NextButton({ onClick, ref }: { onClick: () => void; ref?: Ref<HTMLButtonElement> }) {
  return (
    <button
      type="button"
      ref={ref}
      onClick={onClick}
      aria-label="다음 문제"
      // scroll-mb: 화면 안으로 끌어올 때 바닥(홈 인디케이터)에 붙지 않고 한 줄 위에 멈춘다.
      className="shrink-0 whitespace-nowrap scroll-mb-[calc(var(--safe-bottom)+1rem)] min-h-[48px] px-6 text-small font-semibold rounded-sm bg-[color:var(--fg)] text-[color:var(--bg)] active:opacity-80 transition-opacity"
    >
      다음 →
    </button>
  );
}
