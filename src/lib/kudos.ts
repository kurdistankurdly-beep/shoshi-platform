// Thank-you notes between teammates. No database here, so it is easy to test.

/** Trims, joins lines, and keeps it short (200 letters). Empty or one-letter notes are refused. */
export function cleanThanks(v: unknown) {
  const s = String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  return s.length >= 2 ? s : null;
}

/** Who got the most thanks (for the "most thanked this month" line). Ties go to the one thanked first. */
export function mostThanked(rows: { toId: string }[]) {
  const n = new Map<string, number>();
  for (const r of rows) n.set(r.toId, (n.get(r.toId) ?? 0) + 1);
  let best: { id: string; count: number } | null = null;
  for (const [id, count] of n) if (!best || count > best.count) best = { id, count };
  return best;
}
