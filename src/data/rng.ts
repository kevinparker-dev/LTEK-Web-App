/**
 * Deterministic pseudo-random source.
 *
 * The demo dataset must be byte-identical on every load — the same trucks, the
 * same jobs, the same numbers — otherwise the client sees a different shop each
 * time they open it. Seeded mulberry32 gives us variety without randomness.
 */

export function createRng(seed: number) {
  let state = seed >>> 0;

  function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    /** Integer in [min, max]. */
    int(min: number, max: number): number {
      return Math.floor(next() * (max - min + 1)) + min;
    },
    /** Float in [min, max], rounded to `decimals`. */
    float(min: number, max: number, decimals = 2): number {
      const value = next() * (max - min) + min;
      const factor = 10 ** decimals;
      return Math.round(value * factor) / factor;
    },
    pick<T>(items: readonly T[]): T {
      return items[Math.floor(next() * items.length)]!;
    },
    /** `count` distinct members of `items` (or all of them, if fewer). */
    sample<T>(items: readonly T[], count: number): T[] {
      const pool = [...items];
      const out: T[] = [];
      const take = Math.min(count, pool.length);
      for (let i = 0; i < take; i += 1) {
        out.push(pool.splice(Math.floor(next() * pool.length), 1)[0]!);
      }
      return out;
    },
    /** True with the given probability. */
    chance(probability: number): boolean {
      return next() < probability;
    },
  };
}

export type Rng = ReturnType<typeof createRng>;
