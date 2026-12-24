import Link from "next/link";
import { ModePageShell } from "@/components/ModePageShell";

export default function NotFound() {
  return (
    <ModePageShell title="迷子">
      <p className="text-body text-[color:var(--fg)] break-keep">찾는 화면이 없어요.</p>
      <p className="mt-2 text-small text-[color:var(--fg-soft)] break-keep">주소가 바뀌었거나 잘못 적힌 것 같아요.</p>
      <Link
        href="/"
        className="mt-8 flex min-h-[52px] items-center justify-center rounded-sm bg-[color:var(--fg)] px-4 text-body font-semibold text-[color:var(--bg)] active:opacity-80 transition-opacity"
      >
        홈으로
      </Link>
    </ModePageShell>
  );
}
