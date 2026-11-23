// What a monthly package includes, and how much of it this month already uses. No database here, so it is easy to test.

export type AllowancePkg = { reelsPerMonth: number | null; designsPerMonth: number | null };
export type AllowanceRow = { kind: "reels" | "designs"; used: number; max: number; level: "ok" | "full" | "over" };

/** Reels count as reels; every other post format (post, carousel, story) counts as a design. */
export const isReel = (format: string) => format === "reel";

/** Adds up all active packages (a client can have two), then counts this month's planned posts. */
export function allowance(pkgs: AllowancePkg[], posts: { format: string }[]): AllowanceRow[] {
  const maxReels = pkgs.reduce((a, p) => a + (p.reelsPerMonth ?? 0), 0);
  const maxDesigns = pkgs.reduce((a, p) => a + (p.designsPerMonth ?? 0), 0);
  const reels = posts.filter((p) => isReel(p.format)).length;
  const designs = posts.length - reels;
  const level = (used: number, max: number): AllowanceRow["level"] => (used > max ? "over" : used === max ? "full" : "ok");
  const rows: AllowanceRow[] = [];
  if (maxReels > 0) rows.push({ kind: "reels", used: reels, max: maxReels, level: level(reels, maxReels) });
  if (maxDesigns > 0) rows.push({ kind: "designs", used: designs, max: maxDesigns, level: level(designs, maxDesigns) });
  return rows;
}
