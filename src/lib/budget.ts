/** Monthly spending limits per expense type (rent, equipment, marketing...). */

export type BudgetLevel = "none" | "ok" | "near" | "over";

/**
 * Where a category stands this month. "near" means 80% is used, or the spending pace so far
 * would pass the limit by the end of the month (only judged after the first week).
 */
export function budgetState(spent: number, limit: number | null | undefined, now = new Date()) {
  if (!limit || limit <= 0) return { level: "none" as BudgetLevel, pct: 0, pace: spent };
  const day = now.getDate(), days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const pace = day >= 7 ? Math.round((spent / day) * days) : spent;
  const pct = Math.round((spent / limit) * 100);
  const level: BudgetLevel = spent > limit ? "over" : spent >= limit * 0.8 || pace > limit ? "near" : "ok";
  return { level, pct, pace };
}

/** Which warning a new expense crosses: 80% or 100% of the limit (or none). */
export function limitCrossed(before: number, after: number, limit: number | null | undefined): 0.8 | 1 | null {
  if (!limit || limit <= 0) return null;
  if (before <= limit && after > limit) return 1;
  if (before < limit * 0.8 && after >= limit * 0.8) return 0.8;
  return null;
}
