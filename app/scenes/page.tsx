"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ModePageShell } from "@/components/ModePageShell";
import { SpeakMission } from "@/components/SpeakMission";
import { useCardsStore } from "@/lib/cards-store";
import { useStore } from "@/lib/store";
import { cardKey } from "@/lib/srs";
import { SCENES, sceneCards } from "@/lib/scenes";
import { useIsClient } from "@/lib/use-is-client";

/** 이 단계 이상이면 「익힌」 표현으로 친다 (3일 이상 간격으로 기억난 것). */
const LEARNED_BOX = 3;

/**
 * 장면별 회화(場面) — 생활 장면별로 내가 말할 표현을 얼마나 익혔는지.
 * 장면을 누르면 그 장면만 모은 순발력 말하기로 간다.
 */
export default function ScenesPage() {
  const mounted = useIsClient();
  return <ModePageShell title="場面">{mounted ? <Scenes /> : null}</ModePageShell>;
}

function Scenes() {
  const expressions = useCardsStore((s) => s.expressions);
  const learningStates = useStore((s) => s.learningStates);
  const ownsKansai = useStore((s) => s.progression?.items?.includes("pack:kansai") ?? false);

  const { rows, total, learned } = useMemo(() => {
    // 한 표현이 여러 장면에 들어갈 수 있어 전체 합계는 중복 없이 센다.
    const all = new Set<string>();
    const done = new Set<string>();
    const rows = SCENES.map((scene) => {
      const cards = sceneCards(scene, expressions);
      let seen = 0;
      let learned = 0;
      for (const c of cards) {
        all.add(c.id);
        const s = learningStates[cardKey("expression", c.id)];
        if (!s || s.lastReviewed === 0) continue;
        seen++;
        if (s.box >= LEARNED_BOX) {
          learned++;
          done.add(c.id);
        }
      }
      return { scene, total: cards.length, seen, learned };
    }).filter((r) => r.total > 0);
    return { rows, total: all.size, learned: done.size };
  }, [expressions, learningStates]);

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-3">
        <p className="text-small text-[color:var(--fg-soft)] leading-relaxed break-keep">
          편의점·식당·교통처럼 자주 마주치는 장면별로, 내가 말할 표현을 얼마나 익혔는지 봐요. 장면을 누르면 그 장면 표현만 모아 말하기 연습을 해요.
        </p>
        <SpeakMission />
      </section>

      <section className="flex flex-col gap-3" aria-label="장면별 익힘">
        <div className="flex items-baseline justify-between">
          <h2 className="text-tiny tracking-[0.18em] text-[color:var(--fg-faint)] font-medium">장면별 익힘</h2>
          <span className="text-caption tabular-nums text-[color:var(--fg-soft)]">
            익힘 {learned} / {total}
          </span>
        </div>
        <ul className="flex flex-col gap-px bg-[color:var(--line)] border border-[color:var(--line)] rounded-sm overflow-hidden">
          {rows.map(({ scene, total, seen, learned }) => {
            const pct = Math.round((learned / total) * 100);
            return (
              <li key={scene.id}>
                <Link
                  href={scene.id === "repair" ? "/quick" : `/quick?set=scene:${scene.id}`}
                  aria-label={`${scene.ko} — 익힘 ${learned}/${total}, 본 것 ${seen}. 말하기 연습`}
                  className="bg-[color:var(--bg)] flex items-center gap-3 px-4 py-3 min-h-[52px] hover:bg-[color:var(--bg-deep)] transition-colors"
                >
                  <span className="flex-1 min-w-0 text-small text-[color:var(--fg)]">
                    {scene.ko}{" "}
                    <span lang="ja" className="inline-block whitespace-nowrap text-caption text-[color:var(--fg-faint)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                      {scene.jp}
                    </span>
                  </span>
                  <span className="relative shrink-0 h-1.5 w-16 min-[380px]:w-20 rounded-full overflow-hidden bg-[color:var(--bg-deep)]" aria-hidden="true">
                    <span className="absolute inset-y-0 left-0 bg-[color:var(--accent-progress)]" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="shrink-0 w-14 text-right text-caption tabular-nums text-[color:var(--fg-faint)]">
                    {learned}/{total}
                  </span>
                  <span className="shrink-0 text-caption text-[color:var(--fg-soft)]" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="text-caption text-[color:var(--fg-faint)] leading-relaxed break-keep">
          익힘은 복습 {LEARNED_BOX}단계 이상인 표현이에요. 점원이 하는 말은 「대답」 연습에서 따로 다뤄요.
        </p>
      </section>

      <section className="flex flex-col gap-3" aria-label="함께 하면 좋은 연습">
        <h2 className="text-tiny tracking-[0.18em] text-[color:var(--fg-faint)] font-medium">함께 하면 좋은 연습</h2>
        <ul className="flex flex-col gap-px bg-[color:var(--line)] border border-[color:var(--line)] rounded-sm overflow-hidden">
          {[
            { href: "/scenes/show", ko: "보여 주는 카드", note: "말이 막힐 때 화면째 보여 주기 · 주소·알레르기" },
            { href: "/quick?set=reply", ko: "점원 말 듣고 대답하기", note: "계산대·식당에서 되풀이되는 질문" },
            { href: "/listening?kind=number", ko: "가격·시간 숫자 듣기", note: "「千二百円」을 바로 알아듣게" },
            { href: "/quick?set=words", ko: "단어 바로 꺼내기", note: "공부한 단어를 5초 안에 말로" },
            { href: "/reading", ko: "소리 내어 읽기", note: "간판·안내문 읽는 연습" },
            ...(ownsKansai ? [] : [{ href: "/shop", ko: "관서 사투리 한마디 팩", note: "오사카에서 들리는 말 (상점)" }]),
          ].map((it) => (
            <li key={it.href}>
              <Link
                href={it.href}
                className="bg-[color:var(--bg)] flex items-center justify-between gap-3 px-4 py-3 min-h-[52px] hover:bg-[color:var(--bg-deep)] transition-colors"
              >
                <span className="min-w-0">
                  <span className="block text-small text-[color:var(--fg)]">{it.ko}</span>
                  <span className="block text-caption text-[color:var(--fg-faint)] break-keep">{it.note}</span>
                </span>
                <span className="shrink-0 text-caption text-[color:var(--fg-soft)]" aria-hidden="true">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
