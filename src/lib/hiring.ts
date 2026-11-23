import { k } from "./admin-dict";

export const JOB_KINDS = ["FULL", "PART", "FREELANCE"] as const;
export const APPLICATION_STATUSES = ["NEW", "TALKING", "HIRED", "NO"] as const;

export const JOB_KIND_LABEL: Record<string, string> = { FULL: k("Full time"), PART: k("Part time"), FREELANCE: k("Freelance") };
export const APPLICATION_STATUS: Record<string, { label: string; pill: string }> = {
  NEW: { label: k("New"), pill: "pill-o" },
  TALKING: { label: k("Talking"), pill: "pill-y" },
  HIRED: { label: k("Hired"), pill: "pill-g" },
  NO: { label: k("Not now"), pill: "pill bg-line text-ink-2" },
};
