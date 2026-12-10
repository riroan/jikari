"use client";

import { DEFAULT_PROGRESSION, EARN, speakMission } from "@/lib/progression";
import { useStore } from "@/lib/store";
import { useClientNow } from "@/lib/use-is-client";

/** 오늘의 말하기 미션 한 줄 — 음성으로 확인된 정답 수 / 목표, 채우면 보너스. */
export function SpeakMission({ className = "" }: { className?: string }) {
  const now = useClientNow();
  const p = useStore((s) => s.progression ?? DEFAULT_PROGRESSION);
  if (!now) return null;
  const { done, goal, claimed } = speakMission(p, now);
  return (
    <p className={`text-caption text-[color:var(--fg-faint)] ${className}`} aria-label={`오늘의 말하기 미션 ${done}/${goal}`}>
      오늘의 말하기{" "}
      <span className="tabular-nums text-[color:var(--fg-soft)]">
        {done}/{goal}
      </span>
      {claimed ? (
        <span className="text-[color:var(--accent-progress-text)]"> · 달성 +{EARN.speakBonus}</span>
      ) : (
        <span> · 마이크로 맞히면 채워져요, 다 채우면 +{EARN.speakBonus}</span>
      )}
    </p>
  );
}
