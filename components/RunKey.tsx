"use client";

import { useSearchParams } from "next/navigation";
import { useLevelPref } from "@/lib/use-level";

/** 모드(공부·연습·랭크전)·난이도·?weak가 바뀌면 새 판 — 진행 수와 약점 덱 스냅샷이 mount 시점에 고정돼서. */
export function RunKey({ children }: { children: React.ReactNode }) {
  const q = useSearchParams();
  const [level] = useLevelPref();
  return (
    <div key={`${q.get("mode")}|${q.get("weak")}|${level}`} className="contents">
      {children}
    </div>
  );
}

export function WeakEmptyNotice() {
  return (
    <p className="mb-4 text-caption text-[color:var(--fg-faint)]">
      약점 카드가 없어요. 전체 덱으로 진행해요
    </p>
  );
}
