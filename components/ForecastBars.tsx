const WEEKDAYS_KO = ["일", "월", "화", "수", "목", "금", "토"] as const;

/** 오늘 · 내일 · 그 뒤는 요일 한 글자. */
export function forecastDayLabel(now: number, offset: number): string {
  if (offset === 0) return "오늘";
  if (offset === 1) return "내일";
  const d = new Date(now);
  return WEEKDAYS_KO[new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12).getDay()];
}

const BAR_MAX_PX = 44;

/**
 * 7-day review forecast strip (WaniKani-style, but quiet): one column per
 * day, count above, bar in --accent-progress, label below. Zero days are a
 * hairline so the baseline stays continuous. Today's bar is full strength;
 * later days sit at reduced opacity so the eye lands on what's due now.
 */
export function ForecastBars({ days, now }: { days: readonly number[]; now: number }) {
  const max = Math.max(1, ...days);
  const labels = days.map((_, i) => forecastDayLabel(now, i));
  const summary = `복습 예보: ${days.map((n, i) => `${labels[i]} ${n}장`).join(", ")}`;

  return (
    <div role="img" aria-label={summary} data-testid="forecast-bars">
      <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
        {days.map((n, i) => (
          <div key={i} className="flex flex-col items-center justify-end min-w-0">
            <span
              className={`text-caption tabular-nums leading-tight mb-1 ${
                n === 0 ? "text-[color:var(--fg-faint)]" : "text-[color:var(--fg-soft)]"
              }`}
            >
              {n}
            </span>
            <div className="w-full flex items-end" style={{ height: BAR_MAX_PX }}>
              {n === 0 ? (
                <div className="w-full" style={{ height: 1, background: "var(--line)" }} />
              ) : (
                <div
                  data-bar
                  className="w-full rounded-[2px]"
                  style={{
                    height: Math.max(3, Math.round((n / max) * BAR_MAX_PX)),
                    background: "var(--accent-progress)",
                    opacity: i === 0 ? 1 : 0.55,
                  }}
                />
              )}
            </div>
            <span
              className={`text-caption leading-tight mt-1.5 whitespace-nowrap ${
                i === 0 ? "text-[color:var(--fg)] font-medium" : "text-[color:var(--fg-faint)]"
              }`}
            >
              {labels[i]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
