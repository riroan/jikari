"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { bandProgress, ratingBand, ratingOf, type RatingKey } from "@/lib/rating";

/** 다음 띠까지의 막대. 채움은 지금 띠 안에서의 위치. */
export function BandBar({ rating }: { rating: number }) {
  return (
    <div className="h-1 rounded-full bg-[color:var(--line)] overflow-hidden" aria-hidden="true">
      <div
        className="h-1 rounded-full bg-[color:var(--accent-progress)] transition-[width]"
        style={{ width: `${Math.round(bandProgress(rating).ratio * 100)}%` }}
      />
    </div>
  );
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "±0");

/** 랭크전 머리 줄: 지금 레이팅과 방금 답으로 움직인 만큼. */
export function RankStrip({ rankKey }: { rankKey: RatingKey }) {
  const rating = Math.round(ratingOf(useStore((s) => s.ratings), rankKey));
  const [seen, setSeen] = useState({ rating, delta: null as number | null });
  if (seen.rating !== rating) setSeen({ rating, delta: rating - seen.rating });
  const { next, left } = bandProgress(rating);
  return (
    <section aria-label="랭크전" className="-mt-2 mb-5">
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-caption tabular-nums text-[color:var(--fg-faint)]">
        <span className="whitespace-nowrap">
          랭크전 <span className="text-[color:var(--fg)]">N{ratingBand(rating)}</span>{" "}
          <span data-testid="rank-rating" className="text-[color:var(--fg)]">{rating}</span>
          {seen.delta !== null && (
            <span
              role="status"
              className={`ml-2 ${seen.delta < 0 ? "text-[color:var(--fg-soft)]" : "text-[color:var(--accent-progress-text)]"}`}
            >
              {signed(seen.delta)}
            </span>
          )}
        </span>
        {next && <span className="whitespace-nowrap">N{next}까지 {left}</span>}
      </div>
      <BandBar rating={rating} />
    </section>
  );
}

/** 요약에 붙는 이번 판 레이팅 변화. */
export function RankResult({ rankKey, from }: { rankKey: RatingKey; from: number }) {
  const to = Math.round(ratingOf(useStore((s) => s.ratings), rankKey));
  const start = Math.round(from);
  const [a, b] = [ratingBand(start), ratingBand(to)];
  return (
    <p data-testid="rank-result" className="mt-3 text-body tabular-nums text-[color:var(--fg)]">
      레이팅 {start} → {to}{" "}
      <span className={to < start ? "text-[color:var(--fg-soft)]" : "text-[color:var(--accent-progress-text)]"}>
        {signed(to - start)}
      </span>
      {a !== b && (
        <span className="block text-caption text-[color:var(--fg-soft)]">
          N{a} → N{b} {b < a ? "승급" : "강등"}
        </span>
      )}
    </p>
  );
}
