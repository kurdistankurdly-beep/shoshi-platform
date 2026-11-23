import { k } from "./admin-dict";

/** Signals about one client, gathered from invoices, replies, approvals and reviews. */
export type HealthInput = {
  daysLate: number; // the oldest unpaid invoice past its due date (0 = none)
  quietDays: number | null; // days since the client last wrote, asked or approved anything (null = never)
  busy: boolean; // has a monthly package or a project in progress, so silence matters
  waiting: number; // posts or files waiting for their OK
  waitingDays: number; // how long the oldest one has waited
  lastStars: number | null; // their latest review
};

export type HealthLevel = "good" | "watch" | "risk";
export type HealthReason = { key: string; vars?: Record<string, number> };

/**
 * A simple 0–100 score so the owner sees which clients may leave before they do.
 * Late money hurts most, then silence on active work, waiting approvals and a low review.
 */
export function clientHealth(x: HealthInput): { score: number; level: HealthLevel; reasons: HealthReason[] } {
  let score = 100;
  const reasons: HealthReason[] = [];
  if (x.daysLate > 0) {
    score -= x.daysLate > 30 ? 40 : x.daysLate > 7 ? 25 : 10;
    reasons.push({ key: k("Invoice {n} days late"), vars: { n: x.daysLate } });
  }
  if (x.busy) {
    const quiet = x.quietDays ?? 999;
    if (quiet > 30) { score -= 25; reasons.push(x.quietDays === null ? { key: k("Never replied in the portal") } : { key: k("No reply for {n} days"), vars: { n: quiet } }); }
    else if (quiet > 14) { score -= 10; reasons.push({ key: k("No reply for {n} days"), vars: { n: quiet } }); }
  }
  if (x.waiting > 0 && (x.waiting >= 3 || x.waitingDays > 5)) {
    score -= 15;
    reasons.push({ key: k("{n} things waiting for their OK"), vars: { n: x.waiting } });
  }
  if (x.lastStars !== null && x.lastStars <= 3) {
    score -= 20;
    reasons.push({ key: k("Last review: {n} stars"), vars: { n: x.lastStars } });
  }
  score = Math.max(0, score);
  return { score, level: score >= 75 ? "good" : score >= 50 ? "watch" : "risk", reasons };
}

export const HEALTH_PILL: Record<HealthLevel, { label: string; pill: string }> = {
  good: { label: k("Healthy"), pill: "pill-g" },
  watch: { label: k("Watch"), pill: "pill-y" },
  risk: { label: k("At risk"), pill: "pill-r" },
};
