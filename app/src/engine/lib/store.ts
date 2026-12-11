/**
 * Tiny localStorage store: one versioned JSON blob per key, safe on the server (SSR) and when
 * storage is full or blocked. Use `useLocal` in components; keep pure helpers next to the data
 * (and test them), so the demo never depends on a backend.
 */
import { useCallback, useEffect, useState } from "react";

const PREFIX = "hk:";

export function readLocal<T>(key: string, fallback: T, version = 1): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as { v?: number; data?: T };
    return parsed.v === version && parsed.data !== undefined ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal<T>(key: string, data: T, version = 1): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify({ v: version, data }));
  } catch {
    // Full or blocked storage: the demo keeps working in memory.
  }
}

export function clearLocal(key: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PREFIX + key);
}

/** React state that survives a reload. First render uses `fallback` (SSR-safe), then loads. */
export function useLocal<T>(key: string, fallback: T, version = 1) {
  const [value, setValue] = useState<T>(fallback);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setValue(readLocal(key, fallback, version));
    setReady(true);
    // fallback is a seed value; reloading on its identity change would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);
  const set = useCallback(
    (next: T | ((prev: T) => T)) =>
      setValue((prev) => {
        const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        writeLocal(key, v, version);
        return v;
      }),
    [key, version],
  );
  return [value, set, ready] as const;
}

/** Short random id for list items. */
export const newId = () => Math.random().toString(36).slice(2, 10);
