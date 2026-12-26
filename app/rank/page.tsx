"use client";

import Link from "next/link";
import { ModePageShell } from "@/components/ModePageShell";
import { BandBar } from "@/components/RankStrip";
import { overallRating, RANKED_SUBJECTS, ratingBand, ratingOf } from "@/lib/rating";
import { useStore } from "@/lib/store";
import { useIsClient } from "@/lib/use-is-client";

/** 랭크전: 난이도를 고르지 않고 레이팅에 맞춰 푸는 곳. 레이팅은 여기서 시작한 판에서만 움직인다. */
export default function RankPage() {
  const mounted = useIsClient();
  const ratings = useStore((s) => s.ratings);
  if (!mounted) return <ModePageShell title="腕試し" />;
  const overall = overallRating(ratings);
  return (
    <ModePageShell title="腕試し">
      <p className="mb-6 text-small leading-relaxed text-[color:var(--fg-soft)] break-keep [overflow-wrap:anywhere]">
        내 레이팅에 가까운 문제가 나와요. 맞히면 오르고 틀리면 내려가고, 어려운 문제일수록 크게 올라요. 난이도를 골라 푸는
        연습은 레이팅에 영향을 주지 않아요.
      </p>
      <div className="mb-6">
        <div
          className="text-[44px] leading-none font-semibold tabular-nums text-[color:var(--fg)]"
          style={{ fontFamily: "var(--font-jp-serif)", letterSpacing: "-0.03em" }}
        >
          {overall} <span className="text-body text-[color:var(--fg-faint)]">N{ratingBand(overall)}</span>
        </div>
        <p className="mt-2 text-caption text-[color:var(--fg-faint)]">과목 평균</p>
      </div>
      <nav aria-label="랭크전 과목" className="border-t border-[color:var(--line)]">
        {RANKED_SUBJECTS.map(({ key, ko, jp, base }) => {
          const rating = Math.round(ratingOf(ratings, key));
          return (
            <Link
              key={key}
              href={`${base}?mode=rank`}
              aria-label={`${ko} 랭크전, N${ratingBand(rating)} ${rating}`}
              className="block border-b border-[color:var(--line)] py-3 min-h-[52px] active:bg-[color:var(--bg-deep)] transition-colors"
            >
              <span className="mb-2 flex items-baseline justify-between gap-3">
                <span className="flex items-baseline gap-3">
                  <span className="text-body font-medium text-[color:var(--fg)]">{ko}</span>
                  <span
                    lang="ja"
                    className="text-label text-[color:var(--fg-faint)] tracking-[0.08em]"
                    style={{ fontFamily: "var(--font-jp-sans)" }}
                  >
                    {jp}
                  </span>
                </span>
                <span className="text-caption tabular-nums text-[color:var(--fg-soft)] whitespace-nowrap">
                  N{ratingBand(rating)} · {rating} →
                </span>
              </span>
              <BandBar rating={rating} />
            </Link>
          );
        })}
      </nav>
    </ModePageShell>
  );
}
