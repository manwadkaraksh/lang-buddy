"use client";

import { useCallback, useSyncExternalStore } from "react";

const EVENT = "lb-stored-choice";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // private window or blocked storage: the default is used
  }
}

/**
 * A small per-device choice (cards or list) that survives a reload. The first render, on the server and in the browser,
 * always uses `fallback`, so there is no mismatch; the saved choice appears right after. Storage can be missing or throw, and
 * then the choice only lasts until the page closes.
 */
export function useStoredChoice<T extends string>(key: string, options: readonly T[], fallback: T): [T, (value: T) => void] {
  const subscribe = useCallback((onChange: () => void) => {
    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);
  const stored = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const value = options.find((option) => option === stored) ?? fallback;
  const set = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, next);
      } catch {
        // ignore: the choice just will not be remembered
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );
  return [value, set];
}
