'use client';

import { useEffect, useState } from 'react';

/**
 * Current wall-clock time, refreshed on an interval.
 *
 * Reading the clock is inherently impure, so it is isolated here rather than
 * scattered through components: everything that needs "now" subscribes to this
 * one source and re-renders on a predictable cadence.
 *
 * Returns 0 before the first tick, which lets callers fall back to a stable
 * value during the server render and avoid a hydration mismatch.
 */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(0);

  useEffect(() => {
    let frame = 0;

    // Deferred to a microtask so the first write is not a synchronous
    // setState inside the effect body.
    const start = () => {
      frame = window.setTimeout(() => setNow(Date.now()), 0);
    };
    start();

    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => {
      window.clearTimeout(frame);
      window.clearInterval(id);
    };
  }, [intervalMs]);

  return now;
}

/** `useNow`, but falling back to the given timestamp until the first tick. */
export function useNowOr(fallback: number, intervalMs = 60_000): number {
  const now = useNow(intervalMs);
  return now === 0 ? fallback : now;
}
