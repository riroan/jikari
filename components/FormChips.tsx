"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MixedScript } from "./MixedScript";

/** ?form=으로 바로 들어와도 고른 칩이 가로 스크롤 밖에 숨지 않게 (페이지는 안 움직인다). */
export function keepInView(el: HTMLAnchorElement | null) {
  const row = el?.parentElement;
  if (!el || !row) return;
  const left = el.offsetLeft - row.offsetLeft;
  if (left < row.scrollLeft || left + el.offsetWidth > row.scrollLeft + row.clientWidth)
    row.scrollLeft = left - (row.clientWidth - el.offsetWidth) / 2;
}

/**
 * 활용형 칩: ?form=으로 한 형만 집중해서 연습한다(「て형만」). 퀴즈 모드에서만 쓰이고,
 * 다른 쿼리(mode 등)는 그대로 둔다. 칩이 많아 한 줄 가로 스크롤.
 */
export function FormChips<F extends string>({
  basePath,
  forms,
  labels,
}: {
  basePath: string;
  forms: readonly F[];
  labels: Record<F, string>;
}) {
  const searchParams = useSearchParams();
  if (searchParams.get("mode") === "study") return null;
  const param = searchParams.get("form");
  const active = forms.find((f) => f === param) ?? null;
  const hrefFor = (f: F | null) => {
    const q = new URLSearchParams(searchParams.toString());
    if (f === null) q.delete("form");
    else q.set("form", f);
    const qs = q.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const chip = (f: F | null, label: string) => (
    <Link
      key={f ?? "all"}
      href={hrefFor(f)}
      replace
      aria-current={active === f ? "true" : undefined}
      ref={active === f && f !== null ? keepInView : undefined}
      className={`hit-44 shrink-0 inline-flex items-center min-h-[40px] px-2.5 rounded-sm border text-caption transition-colors ${
        active === f
          ? "border-[color:var(--fg)] text-[color:var(--fg)]"
          : "border-[color:var(--line)] text-[color:var(--fg-faint)] hover:text-[color:var(--fg-soft)]"
      }`}
    >
      <MixedScript text={label} />
    </Link>
  );
  return (
    <nav
      aria-label="연습할 활용형"
      className="-mt-2.5 mb-4.5 py-0.5 -mx-6 px-6 flex gap-1.5 overflow-x-auto [scrollbar-width:none] md:mx-0 md:px-0 md:flex-wrap md:overflow-visible"
    >
      {chip(null, "골고루")}
      {forms.map((f) => chip(f, labels[f]))}
    </nav>
  );
}
