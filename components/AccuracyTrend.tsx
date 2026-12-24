import type { AccuracyTrend as Trend, RecentStats } from "@/lib/review-log";

/** cardKey의 mode → 진도 페이지와 같은 한국어 라벨. 조사는 문장 mode를 함께 쓴다. */
export const MODE_LABELS_KO: Readonly<Record<string, string>> = {
  kanji: "한자",
  vocab: "단어",
  sentence: "문장",
  grammar: "문법",
  expression: "일상표현",
  conjugation: "활용",
  adjective: "형용사",
  listening: "듣기",
};

/** 단계별 정답률은 이만큼 답해야 보여 준다 (적으면 숫자가 출렁인다). */
const MIN_STAGE = 5;
const STRIP_PX = 44;

const md = (t: number) => {
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};
const dayAt = (start: number, i: number) => {
  const d = new Date(start);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + i).getTime();
};

/**
 * 한 줄: 라벨 · (정답률 막대) · 값. 막대는 가운데 남는 폭을 채워 행 높이를 늘리지 않는다.
 * 큰 글씨(iOS 더 큰 텍스트)에서 폭이 모자라면 막대가 줄어들 뿐 글자끼리 겹치지 않는다.
 */
function Row({ label, value, pct }: { label: string; value: string; pct?: number }) {
  return (
    <li
      className="flex items-center justify-between gap-3 py-2.5 border-t border-[color:var(--line)] text-body"
      style={{ minHeight: 44 }}
    >
      <span className={`text-[color:var(--fg)] shrink-0 ${pct !== undefined ? "min-w-[4.5em]" : ""}`}>{label}</span>
      {pct !== undefined && (
        <span className="flex-1 min-w-0 max-w-[160px] ml-auto h-[2px]" style={{ background: "var(--line)" }} aria-hidden="true">
          <span className="block h-full" style={{ width: `${pct}%`, background: "var(--accent-progress)" }} />
        </span>
      )}
      <span className="tabular-nums text-[color:var(--fg-soft)] shrink-0 text-right">{value}</span>
    </li>
  );
}

/**
 * 최근 30일 정답률 (WaniKani·Anki 통계처럼, 조용하게). 하루 한 칸 — 높이가 그날 정답률,
 * 답이 없던 날은 머리카락 선. 오늘 칸만 진하게. 아래는 과목별·단계별.
 */
export function AccuracyTrend({ trend, recent = null }: { trend: Trend; recent?: RecentStats | null }) {
  const { days, start } = trend;
  const last = days.length - 1;
  const answered = days
    .map((d, i) => ({ ...d, i }))
    .filter((d): d is { n: number; accuracy: number; i: number } => d.accuracy !== null);
  const worst = answered.reduce((a, b) => (b.accuracy < a.accuracy ? b : a), answered[0]);
  const summary =
    `최근 ${days.length}일 정답률 ${trend.accuracy}%, ${trend.answers}개 답변, ${answered.length}일 공부함.` +
    (worst ? ` 가장 낮은 날 ${md(dayAt(start, worst.i))} ${worst.accuracy}%.` : "") +
    (days[last].accuracy !== null ? ` 오늘 ${days[last].accuracy}%.` : " 오늘은 아직 답이 없음.");
  const stages = [
    { label: "새 카드 · 1–2단계", ...trend.young },
    { label: "익힌 카드 · 4–5단계", ...trend.mature },
  ].filter((s) => s.n >= MIN_STAGE);
  const modes = trend.modes.filter((m) => MODE_LABELS_KO[m.mode]);

  return (
    <>
      <div className="pt-3 pb-3 border-t border-[color:var(--line)]">
        <div role="img" aria-label={summary} data-testid="accuracy-strip">
          <div
            className="grid items-end gap-[2px]"
            style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`, height: STRIP_PX }}
            aria-hidden="true"
          >
            {days.map((d, i) =>
              d.accuracy === null ? (
                <div key={i} style={{ height: 1, background: "var(--line)" }} />
              ) : (
                <div
                  key={i}
                  data-bar
                  className="rounded-[1px]"
                  style={{
                    height: Math.max(2, Math.round((d.accuracy / 100) * STRIP_PX)),
                    background: "var(--accent-progress)",
                    opacity: i === last ? 1 : 0.55,
                  }}
                />
              ),
            )}
          </div>
          <div className="flex justify-between mt-1.5 text-caption leading-tight tabular-nums" aria-hidden="true">
            <span className="text-[color:var(--fg-faint)]">{md(start)}</span>
            <span className="text-[color:var(--fg)] font-medium">오늘</span>
          </div>
        </div>
      </div>
      <ul role="list">
        <Row label="30일 정답률" value={`${trend.accuracy}% · ${trend.answers}개`} />
        {recent && <Row label="최근 7일" value={`${recent.accuracy}% · 하루 ${recent.perDay}개`} />}
        {recent && recent.typed.n > 0 && recent.choice.n > 0 && (
          <Row label="고르기 / 쓰기 (7일)" value={`${recent.choice.accuracy}% / ${recent.typed.accuracy}%`} />
        )}
        {modes.map((m) => (
          <Row key={m.mode} label={MODE_LABELS_KO[m.mode]} value={`${m.accuracy}% · ${m.n}개`} pct={m.accuracy} />
        ))}
        {stages.map((s) => (
          <Row key={s.label} label={s.label} value={`${s.accuracy}% · ${s.n}개`} />
        ))}
      </ul>
    </>
  );
}
