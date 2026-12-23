"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MixRun } from "@/components/MixRun";
import { ModePageShell } from "@/components/ModePageShell";
import { useCardsStore } from "@/lib/cards-store";
import { useIsClient } from "@/lib/use-is-client";
import { pickReview, toEntries } from "@/lib/review-entries";

export default function ReviewPage() {
  const mounted = useIsClient();
  const ready = useCardsStore((s) => s.ready);
  return (
    <ModePageShell title="復習">
      {mounted && ready ? <Session /> : null}
    </ModePageShell>
  );
}

/** 덱은 한 번만 뽑는다 — 답할 때마다 due가 줄어도 순서가 흔들리지 않게. */
const buildEntries = () => toEntries(pickReview());

function Session() {
  const router = useRouter();
  // "계속하기"를 누르면 남은 due로 새 덱을 뽑는다.
  const [round, setRound] = useState(0);
  const [entries, setEntries] = useState(buildEntries);

  if (entries.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-caption text-[color:var(--fg-faint)] leading-relaxed">
          오늘 복습할 카드가 없어요. 공부나 퀴즈를 풀면 여기에 쌓여요.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/vocab?mode=study"
            className="inline-flex items-center min-h-[48px] px-4 rounded-sm border border-[color:var(--fg)] text-body font-medium text-[color:var(--fg)] hover:bg-[color:var(--bg-deep)]"
          >
            단어 공부하기 →
          </Link>
          <Link
            href="/"
            className="inline-flex items-center min-h-[48px] px-4 rounded-sm border border-[color:var(--line)] text-body text-[color:var(--fg-soft)] hover:bg-[color:var(--bg-deep)]"
          >
            홈으로
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <MixRun
        key={round}
        entries={entries}
        onExit={() => {
          const next = buildEntries();
          if (next.length === 0) return router.push("/");
          setEntries(next);
          setRound((r) => r + 1);
        }}
      />
    </div>
  );
}
