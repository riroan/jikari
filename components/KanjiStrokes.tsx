"use client";

import { useEffect, useState } from "react";
import { loadStrokes, strokeStart } from "@/lib/kanji-strokes";
import { useLocalPref } from "@/lib/use-local-pref";
import { isOnOffPref } from "@/lib/use-quiz-run";

export const STROKES_OPEN_KEY = "jikari-strokes-open";

/**
 * 획순 한 줄: 「획순 N획 · 보기」. 열면 한 획씩 그려지고, 그림을 누르면 다시 그린다.
 * 획 데이터는 그 한자가 든 조각만 늦게 불러온다 (lib/kanji-strokes).
 */
export function KanjiStrokes({ kanji }: { kanji: string }) {
  const [loaded, setLoaded] = useState<{ kanji: string; strokes: string[] | null } | null>(null);
  // 한 번 펼치면 다음 한자에서도 펼친 채로 (이 기기만)
  const [openPref, setOpenPref] = useLocalPref<"on" | "off">(STROKES_OPEN_KEY, "off", isOnOffPref);
  const open = openPref === "on";
  const [play, setPlay] = useState(0);

  useEffect(() => {
    let alive = true;
    loadStrokes(kanji).then((strokes) => {
      if (alive) setLoaded({ kanji, strokes });
    });
    return () => {
      alive = false;
    };
  }, [kanji]);

  const strokes = loaded?.kanji === kanji ? loaded.strokes : null;
  if (!strokes) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <span className="shrink-0 px-1.5 py-0.5 rounded-sm border border-[color:var(--line)] bg-[color:var(--bg-deep)] text-tiny text-[color:var(--fg-faint)]">
          획순
        </span>
        <span className="text-body text-[color:var(--fg)] tabular-nums">{strokes.length}획</span>
        <button
          type="button"
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setOpenPref(open ? "off" : "on");
            setPlay((n) => n + 1);
          }}
          className="hit-44 min-h-[32px] px-1 text-caption text-[color:var(--fg-faint)] underline decoration-[color:var(--line)] underline-offset-4 hover:text-[color:var(--fg)]"
        >
          {open ? "접기" : "보기"}
        </button>
      </div>
      {open && (
        <button
          type="button"
          aria-label={`${kanji} 획순 다시 그리기`}
          onClick={(e) => {
            e.stopPropagation();
            setPlay((n) => n + 1);
          }}
          className="self-center rounded-sm border border-[color:var(--line)] bg-[color:var(--bg)]"
        >
          <svg key={play} viewBox="0 0 109 109" width={168} height={168} aria-hidden="true" className="block">
            <g style={{ stroke: "var(--line)" }} strokeWidth={0.5} strokeDasharray="2 2">
              <line x1={54.5} y1={0} x2={54.5} y2={109} />
              <line x1={0} y1={54.5} x2={109} y2={54.5} />
            </g>
            <g fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              {strokes.map((d, i) => (
                <path key={`g${i}`} d={d} style={{ stroke: "var(--line)" }} />
              ))}
              {strokes.map((d, i) => (
                <path
                  key={`s${i}`}
                  d={d}
                  pathLength={1}
                  className="kvg-stroke"
                  style={{ stroke: "var(--fg)", animationDelay: `${i * 450}ms` }}
                />
              ))}
            </g>
            <g fontSize={6} style={{ fill: "var(--fg-faint)", fontFamily: "var(--font-kr-sans)" }}>
              {strokes.map((d, i) => {
                const s = strokeStart(d);
                return s ? (
                  <text key={`n${i}`} x={s[0] - 5} y={s[1] - 2}>
                    {i + 1}
                  </text>
                ) : null;
              })}
            </g>
          </svg>
        </button>
      )}
    </div>
  );
}
