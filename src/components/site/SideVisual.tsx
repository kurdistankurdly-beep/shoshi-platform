import { Art } from "@/components/Art";

/**
 * The picture beside the title on the Production and Dev pages. Production: a camera monitor with REC,
 * a running timecode and moving audio levels. Dev: a code window where the lines type themselves in.
 * Drawn with HTML and CSS only, so it is light and sharp on any screen.
 */
export function SideVisual({ side }: { side: "PRODUCTION" | "DEV" }) {
  if (side === "PRODUCTION") {
    return (
      <div className="side-vis relative aspect-[4/3] w-full overflow-hidden rounded-[30px_24px_34px_26px] border-4 border-teal bg-ink shadow-[10px_10px_0_var(--color-yellow)]" aria-hidden dir="ltr">
        <Art kind="reel" color="teal" className="absolute inset-0 h-full w-full opacity-90" />
        <div className="absolute inset-4">
          <i className="vf-c tl !border-white" /><i className="vf-c tr !border-white" /><i className="vf-c bl !border-white" /><i className="vf-c br !border-white" />
          <span className="vf-label start-4 !text-white"><b />REC</span>
          <span className="vf-label end-4 !text-white" data-timecode suppressHydrationWarning>00:00:00:00</span>
          <span className="absolute bottom-4 start-4 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold tracking-widest text-white">4K · 25fps</span>
          <span className="eq absolute bottom-4 end-4 flex h-8 items-end gap-[3px]">{[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}</span>
        </div>
      </div>
    );
  }
  const lines: [string, string][][] = [
    [["k", "const "], ["v", "shoshi"], ["p", " = "], ["k", "new "], ["f", "Studio"], ["p", "("], ["s", "\"Erbil\""], ["p", ");"]],
    [["v", "shoshi"], ["p", "."], ["f", "build"], ["p", "({ "], ["v", "web"], ["p", ", "], ["v", "app"], ["p", " });"]],
    [["v", "shoshi"], ["p", "."], ["f", "connect"], ["p", "("], ["s", "\"your business\""], ["p", ");"]],
    [["v", "shoshi"], ["p", "."], ["f", "ship"], ["p", "(); "], ["c", "// ✓ live"]],
  ];
  return (
    <div className="side-vis code-win relative w-full overflow-hidden rounded-[26px_32px_24px_30px] border-4 border-orange bg-ink text-[12px] shadow-[10px_10px_0_var(--color-yellow)] sm:text-[13px] md:text-sm" aria-hidden dir="ltr">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <i className="h-3 w-3 rounded-full bg-teal" /><i className="h-3 w-3 rounded-full bg-orange" /><i className="h-3 w-3 rounded-full bg-yellow" />
        <span className="ms-3 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white/70">shoshi.ts</span>
      </div>
      <div className="grid gap-2 px-5 py-6 font-mono">
        {lines.map((l, n) => (
          <div key={n} className="flex gap-4">
            <span className="w-4 text-end text-white/30">{n + 1}</span>
            <span className="code-line whitespace-pre" style={{ "--n": n } as React.CSSProperties}>{l.map(([k, s], i) => <span key={i} className={`tok-${k}`}>{s}</span>)}</span>
          </div>
        ))}
        <div className="flex gap-4"><span className="w-4 text-end text-white/30">5</span><span className="code-caret" /></div>
      </div>
    </div>
  );
}
