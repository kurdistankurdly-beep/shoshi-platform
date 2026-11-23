/** Where deals come from: leads, wins and money per source, so marketing money goes where it works. */
export type LeadRow = { source: string | null; stage: string; valueUsd: number };

/** "Referral · Lana Café" counts as "Referral"; an empty source is "Other". */
export const sourceKey = (s: string | null) => (s ?? "").split(" · ")[0].trim() || "Other";

export function sourceStats(leads: LeadRow[]) {
  const by = new Map<string, { source: string; leads: number; won: number; lost: number; open: number; wonValue: number; openValue: number }>();
  for (const l of leads) {
    const key = sourceKey(l.source);
    const x = by.get(key) ?? { source: key, leads: 0, won: 0, lost: 0, open: 0, wonValue: 0, openValue: 0 };
    x.leads++;
    if (l.stage === "WON") { x.won++; x.wonValue += l.valueUsd; }
    else if (l.stage === "LOST") x.lost++;
    else { x.open++; x.openValue += l.valueUsd; }
    by.set(key, x);
  }
  return [...by.values()]
    .map((x) => ({ ...x, winRate: x.won + x.lost ? Math.round((x.won / (x.won + x.lost)) * 100) : null }))
    .sort((a, b) => b.wonValue - a.wonValue || b.openValue - a.openValue || b.leads - a.leads);
}
