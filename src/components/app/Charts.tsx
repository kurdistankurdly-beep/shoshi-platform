import { usd } from "@/lib/format";

type Row = { label: string; income: number; cost: number; profit: number };

/** Income and cost bars per month with a profit line. Server-rendered SVG. */
export function MoneyChart({ rows, labels = { income: "Income", costs: "Costs", profit: "Profit", aria: "Monthly income, costs and profit" } }: { rows: Row[]; labels?: { income: string; costs: string; profit: string; aria: string } }) {
  const W = 640, H = 260, pl = 56, pb = 28, pt = 16;
  const top = Math.max(1000, ...rows.map((r) => Math.max(r.income, r.cost)));
  const low = Math.min(0, ...rows.map((r) => r.profit));
  // Nice tick step (1, 2, 2.5 or 5 × 10^k) so labels read cleanly.
  const raw = (top - low) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * mag).find((v) => v >= raw) ?? 10 * mag;
  const min = Math.floor(low / step) * step;
  const max = Math.ceil(top / step) * step;
  const y = (v: number) => pt + (H - pt - pb) * (1 - (v - min) / (max - min));
  const bw = (W - pl - 10) / rows.length;
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + step * i);
  const L = rows.length - 1;
  const pts = rows.map((r, i) => [pl + i * bw + bw * 0.49, y(r.profit)]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={labels.aria}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pl} x2={W - 6} y1={y(t)} y2={y(t)} stroke="#e7eef1" />
          <text x={pl - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#5b6670">${t / 1000}k</text>
        </g>
      ))}
      {rows.map((r, i) => {
        const x = pl + i * bw + bw * 0.15;
        return (
          <g key={r.label + i}>
            <rect x={x} y={y(r.income)} width={bw * 0.32} height={Math.max(0, y(0) - y(r.income))} rx="4" fill="#4bb8d0"><title>{`${labels.income} ${usd(r.income)}`}</title></rect>
            <rect x={x + bw * 0.36} y={y(r.cost)} width={bw * 0.32} height={Math.max(0, y(0) - y(r.cost))} rx="4" fill="#e8622c"><title>{`${labels.costs} ${usd(r.cost)}`}</title></rect>
            <text x={x + bw * 0.34} y={H - 8} textAnchor="middle" fontSize="12" fill="#5b6670" fontWeight={i === L ? 700 : 400}>{r.label}</text>
          </g>
        );
      })}
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#1f2428" strokeWidth="2.5" />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={i === L ? 6 : 4} fill={i === L ? "#f5c842" : "#1f2428"} stroke="#1f2428" strokeWidth="2"><title>{`${labels.profit} ${usd(rows[i].profit)}`}</title></circle>)}
      <text x={pts[L][0]} y={pts[L][1] - 12} textAnchor="middle" fontSize="12" fontWeight="800" fill="#1f2428">{usd(rows[L].profit)}</text>
    </svg>
  );
}

export function Kpi({ label, value, delta, good, accent = "border-t-teal" }: { label: string; value: string; delta?: string; good?: boolean; accent?: string }) {
  return (
    <div className={`rounded-2xl border border-t-[5px] border-line bg-white p-4 ${accent}`}>
      <div className="text-xs font-bold uppercase tracking-wider text-ink-2">{label}</div>
      <div className="num mt-1 text-[26px] font-black"><span dir="ltr">{value}</span></div>
      {delta && <div className={`text-xs font-bold ${good ? "text-good" : "text-bad"}`}>{delta}</div>}
    </div>
  );
}
