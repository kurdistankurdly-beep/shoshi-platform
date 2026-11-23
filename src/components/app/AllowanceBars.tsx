import type { AllowanceRow } from "@/lib/allowance";

/** "Reels 5 of 8" bars for a monthly package. Used in the client portal and on the client page in the back office. */
export function AllowanceBars({ rows, label }: { rows: AllowanceRow[]; label: { reels: string; designs: string; of: string; full: string; over: string } }) {
  if (!rows.length) return null;
  return (
    <div className="mt-3 grid gap-2" id="allowance">
      {rows.map((r) => (
        <div key={r.kind} data-allowance={r.kind} data-level={r.level}>
          <div className="flex justify-between gap-2 text-sm font-semibold">
            <span>{label[r.kind]} {r.level === "over" ? <span className="pill-r">{label.over}</span> : r.level === "full" ? <span className="pill-y">{label.full}</span> : null}</span>
            <span className="num">{label.of.replace("{a}", String(r.used)).replace("{b}", String(r.max))}</span>
          </div>
          <div className={`bar ${r.level === "over" ? "r" : r.level === "full" ? "y" : ""}`}><i style={{ width: `${Math.min(100, (r.used / r.max) * 100)}%` }} /></div>
        </div>
      ))}
    </div>
  );
}
