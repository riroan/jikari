"use client";

/**
 * 틀린 답을 "실수로 눌렀을 때" 되돌리는 조용한 텍스트 버튼 (Anki undo · Bunpro "oops").
 *
 * 퀴즈 카드는 답을 고른 순간이 아니라 「다음 →」을 눌러야 onResolved를 부르고, 페이지는
 * 그 안에서만 review()·recordQuizResult·run.record 등을 쓴다. 그래서 다음으로 넘어가기
 * 전에는 기록된 것이 하나도 없고, 되돌리기는 카드를 답하기 전 상태로 돌리기만 하면 된다.
 * 넘긴 뒤에는 이 버튼이 사라지므로 이미 쓴 기록을 되돌릴 일도 없다.
 */
export function UndoMisTap({
  onUndo,
  className = "-mt-4 self-start",
}: {
  onUndo: () => void;
  /** 놓일 자리 (여백·정렬). 기본은 버튼 줄 바로 아래 왼쪽. */
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onUndo}
      data-testid="undo-mistap"
      aria-label="실수로 눌렀어요, 답 되돌리기"
      className={`anim-fade-in ${className} inline-flex items-center min-h-[44px] -ml-1 px-1 text-caption text-[color:var(--fg-faint)] hover:text-[color:var(--fg-soft)] underline-offset-4 hover:underline transition-colors`}
    >
      실수로 눌렀어요 · 되돌리기
    </button>
  );
}
