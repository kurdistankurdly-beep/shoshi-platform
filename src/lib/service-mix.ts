/** Which services earn the most for the hours they take: the owner's "what should we sell more of". */
export type ProjectRow = { service: string; side: string; price: number; profit: number; hoursUsed: number };

export function serviceMix(rows: ProjectRow[]) {
  const by = new Map<string, { service: string; side: string; projects: number; revenue: number; profit: number; hours: number }>();
  for (const r of rows) {
    const x = by.get(r.service) ?? { service: r.service, side: r.side, projects: 0, revenue: 0, profit: 0, hours: 0 };
    x.projects++; x.revenue += r.price; x.profit += r.profit; x.hours += r.hoursUsed;
    by.set(r.service, x);
  }
  const out = [...by.values()].map((x) => ({
    ...x,
    margin: x.revenue ? Math.round((x.profit / x.revenue) * 100) : 0,
    perHour: x.hours >= 1 ? Math.round(x.profit / x.hours) : null, // too few hours logged to judge
  }));
  out.sort((a, b) => (b.perHour ?? -1e9) - (a.perHour ?? -1e9) || b.profit - a.profit);
  const judged = out.filter((x) => x.perHour !== null && x.revenue > 0);
  const best = judged.length > 1 ? judged[0].service : null;
  return out.map((x) => ({ ...x, best: x.service === best, weak: x.revenue > 0 && x.margin < 20 }));
}
