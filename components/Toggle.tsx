/** 켬/끔 스위치의 모양만 — 줄 전체가 버튼인 곳(종합 퀴즈·문장 만들기 시작 화면)에서 쓴다. */
export function ToggleMark({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex shrink-0 h-6 w-11 items-center rounded-full border border-[color:var(--line)] transition-colors"
      style={{
        background: checked
          ? "color-mix(in oklab, var(--accent-progress) 85%, transparent)"
          : "var(--bg-deep)",
      }}
    >
      <span
        className="inline-block h-4 w-4 rounded-full transition-transform"
        // 꺼졌을 때 손잡이가 바탕에 묻히지 않게 (다크에서 특히)
        style={{
          transform: checked ? "translateX(23px)" : "translateX(3px)",
          background: checked ? "var(--bg)" : "var(--fg-faint)",
        }}
      />
    </span>
  );
}

export function Toggle({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      // 스위치는 24px 높이 그대로 두고 터치 영역만 위아래로 44px까지 넓힌다.
      className="relative inline-flex shrink-0 rounded-full before:absolute before:inset-x-0 before:-inset-y-2.5 before:content-['']"
    >
      <ToggleMark checked={checked} />
    </button>
  );
}
