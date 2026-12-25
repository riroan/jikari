import type { ComponentProps } from "react";

/**
 * 설정 화면의 선택 상자. 브라우저 기본 모양(사파리는 둥근 회색 상자)은 화면마다 달라
 * appearance를 끄고 꺾쇠를 직접 그린다. 누르면 뜨는 목록은 그대로 기기 것이다.
 */
export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <span className="relative inline-flex shrink-0">
      <select
        {...props}
        className={`h-11 min-w-16 appearance-none rounded-sm border border-[color:var(--line)] bg-transparent pl-3 pr-8 text-body text-[color:var(--fg)] focus:border-[color:var(--fg-soft)] ${className}`}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 12 12"
        className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-[color:var(--fg-faint)]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2.5 4.5 6 8l3.5-3.5" />
      </svg>
    </span>
  );
}
