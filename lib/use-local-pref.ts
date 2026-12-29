"use client";

import { writeSynced } from "./synced-storage";
import { useCallback, useSyncExternalStore } from "react";

/**
 * Tiny localStorage-backed UI preference. lib/device-sync carries the keys listed in
 * SYNCED_VALUES to the server, so a new key must be added there (or to LOCAL_ONLY).
 *
 * The setter triggers a synthetic 'storage' event so multiple components
 * subscribed to the same key stay in sync within the same tab (the
 * native `storage` event only fires on cross-tab updates).
 */
export function useLocalPref<T extends string>(
  key: string,
  fallback: T,
  isValid: (raw: string) => raw is T,
): [T, (next: T) => void] {
  const subscribe = useCallback(
    (cb: () => void) => {
      const handler = (e: StorageEvent) => {
        if (e.key === key || e.key === null) cb();
      };
      window.addEventListener("storage", handler);
      return () => window.removeEventListener("storage", handler);
    },
    [key],
  );

  const getSnapshot = useCallback((): T => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null && isValid(raw)) return raw;
    } catch {
      // localStorage may throw in privacy modes — treat as fallback.
    }
    return fallback;
  }, [key, fallback, isValid]);

  const value = useSyncExternalStore(subscribe, getSnapshot, () => fallback);

  const setValue = useCallback(
    (next: T) => {
      try {
        writeSynced(key, next);
      } catch {
        return;
      }
      // Same-tab notify (native 'storage' only fires across tabs).
      window.dispatchEvent(
        new StorageEvent("storage", { key, newValue: next }),
      );
    },
    [key],
  );

  return [value, setValue];
}
