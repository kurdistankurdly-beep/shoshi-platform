/* Sliding-window counter, kept free of Next.js imports so it can be unit tested. */
export function createLimiter(now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  return {
    /** True when allowed: at most `max` calls per `windowMs` for this key. */
    allow(key: string, max: number, windowMs: number) {
      const t = now();
      const list = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
      if (list.length >= max) {
        hits.set(key, list);
        return false;
      }
      list.push(t);
      hits.set(key, list);
      if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((x) => t - x < windowMs)) hits.delete(k);
      return true;
    },
    reset(key: string) {
      hits.delete(key);
    },
  };
}
