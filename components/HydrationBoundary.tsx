"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useCardsStore } from "@/lib/cards-store";
import { getProgressLoadFailed, MERGED_EVENT, RESYNC_EVENT, subscribeSync } from "@/lib/remote-storage";
import { startDeviceSync } from "@/lib/device-sync";
import { useStore } from "@/lib/store";
import { primeSpeech } from "@/lib/tts";

export function HydrationBoundary({ children }: { children: React.ReactNode }) {
  const ready = useCardsStore((s) => s.ready);
  const error = useCardsStore((s) => s.error);
  const hydrate = useCardsStore((s) => s.hydrate);

  const progressFailed = useSyncExternalStore(subscribeSync, getProgressLoadFailed, () => false);

  const retrying = useRef(false);
  const [progressHydrated, setProgressHydrated] = useState(() =>
    typeof window !== "undefined" && useStore.persist.hasHydrated()
  );

  // 기기 기록(글 진도·카드 위치·메모 …)을 먼저 맞추고 연다 — 화면은 열릴 때 그 값을 읽는다
  const [synced, setSynced] = useState(false);
  useEffect(() => {
    void startDeviceSync().then(() => setSynced(true));
  }, []);

  useEffect(() => {
    void hydrate();
    // 미리 만든 음성 목록 — 첫 재생부터 GCP 음성이 나오게 시작할 때 받아 둔다.
    primeSpeech();
    // If hydration finished between the lazy-init snapshot and this
    // effect firing, the listener path below handles it — no
    // synchronous setState in the effect body (lint rule
    // react-hooks/set-state-in-effect).
    if (useStore.persist.hasHydrated()) return;
    const unsub = useStore.persist.onFinishHydration(() =>
      setProgressHydrated(true),
    );
    void useStore.persist.rehydrate();
    return unsub;
  }, [hydrate]);

  // Back online after running on the SW's offline snapshot: re-GET fresh, merge queued answers, PUT once.
  useEffect(() => {
    let again = false; // an event arrived while a rehydrate was running: run once more after it
    const resync = () => {
      if (retrying.current) {
        again = true;
        return;
      }
      retrying.current = true;
      void Promise.resolve(useStore.persist.rehydrate()).finally(() => {
        retrying.current = false;
        if (again) {
          again = false;
          resync();
        }
      });
    };
    window.addEventListener(RESYNC_EVENT, resync);
    window.addEventListener(MERGED_EVENT, resync);
    return () => {
      window.removeEventListener(RESYNC_EVENT, resync);
      window.removeEventListener(MERGED_EVENT, resync);
    };
  }, []);

  if (error || (progressFailed && progressHydrated)) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-5 p-8 text-center">
        <p
          className="text-caption text-[color:var(--accent-korean)] leading-relaxed"
          style={{ fontFamily: "var(--font-jp-sans)" }}
        >
          데이터를 불러올 수 없습니다.
          <br />
          <span className="text-[color:var(--fg-faint)]">
            {error ?? "학습 기록을 가져오지 못했어요. 연결을 확인해 주세요."}
          </span>
        </p>
        <button
          type="button"
          onClick={() => {
            void hydrate();
            // Always rehydrate (error may come from either load); one at a time so
            // overlapping retries can't interleave their GET/merge.
            if (retrying.current) return;
            retrying.current = true;
            void Promise.resolve(useStore.persist.rehydrate()).finally(() => {
              retrying.current = false;
            });
          }}
          className="inline-flex items-center min-h-[44px] px-4 text-caption tracking-tab text-[color:var(--fg-soft)] border border-[color:var(--line)] rounded-sm hover:bg-[color:var(--bg-deep)] transition-colors"
          style={{ fontFamily: "var(--font-kr-sans)" }}
        >
          다시 시도
        </button>
      </div>
    );
  }

  if (!ready || !progressHydrated || !synced) {
    return (
      <div className="min-h-full w-full max-w-[390px] mx-auto px-6 pt-[calc(var(--safe-top)+2rem)]">
        <h1
          className="text-title leading-none font-semibold tracking-wide"
          style={{ fontFamily: "var(--font-jp-serif)" }}
        >
          jikari
        </h1>
      </div>
    );
  }

  return <>{children}</>;
}
