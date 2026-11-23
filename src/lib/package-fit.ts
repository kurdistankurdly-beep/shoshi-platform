// "Which package fits me?" on the packages page. No database here, so it is easy to test.

export type FitNeed = "content" | "tech" | "both";
export type FitHow = "monthly" | "once";
export type FitBudget = "low" | "mid" | "high";
export type FitPackage = { slug: string; side: "PRODUCTION" | "DEV" | "BOTH"; priceUsd: number | null; priceUnit: string; popular?: boolean };

const SIDE: Record<FitNeed, FitPackage["side"]> = { content: "PRODUCTION", tech: "DEV", both: "BOTH" };
/** Top of each budget step, in dollars (a month, or the whole job when it is a one-time job). */
export const BUDGET_MAX: Record<FitBudget, number> = { low: 600, mid: 1500, high: Infinity };

/**
 * Picks the package that best matches three answers: the right side first, then monthly or one-time,
 * then the fullest package that still fits the budget. Packages with no price ("ask for a quote") only
 * win when nothing else is close. Returns null only when there are no packages at all.
 */
export function fitPackage(pkgs: FitPackage[], need: FitNeed, how: FitHow, budget: FitBudget): { slug: string; overBudget: boolean } | null {
  if (!pkgs.length) return null;
  const sidePk = pkgs.filter((p) => p.side === SIDE[need]);
  const pool = sidePk.length ? sidePk : pkgs;
  const monthly = (p: FitPackage) => p.priceUnit === "month";
  const sameWay = pool.filter((p) => (how === "monthly" ? monthly(p) : !monthly(p)));
  const list = sameWay.length ? sameWay : pool;
  const priced = list.filter((p) => p.priceUsd != null).sort((a, b) => a.priceUsd! - b.priceUsd!);
  const max = BUDGET_MAX[budget];
  const fits = priced.filter((p) => p.priceUsd! <= max);
  if (fits.length) return { slug: fits[fits.length - 1].slug, overBudget: false };
  // Nothing fits: a big budget goes to the custom package, a small one to the cheapest with a note.
  const custom = list.find((p) => p.priceUsd == null);
  if (budget === "high" && custom) return { slug: custom.slug, overBudget: false };
  if (priced.length) return { slug: priced[0].slug, overBudget: true };
  return { slug: (custom ?? list[0]).slug, overBudget: false };
}
