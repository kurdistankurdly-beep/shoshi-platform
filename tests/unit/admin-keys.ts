// Collects the English back-office texts that need Kurdish and Arabic versions.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import * as C from "../../src/lib/constants";

const ROOT = join(__dirname, "../..");
const FILES = [
  "src/app/admin", "src/app/invoice", "src/app/report", "src/lib/admin-i18n.ts", "src/components/app/TaskCard.tsx", "src/app/actions/admin.ts", "src/app/actions/account.ts", "src/app/actions/portal.ts", "src/app/actions/public.ts", "src/app/actions/auth.ts", "src/app/actions/support.ts", "src/app/actions/timeoff.ts", "src/lib/timeoff.ts", "src/lib/daily.ts", "src/lib/referral.ts", "src/lib/goals.ts", "src/app/actions/proposals.ts", "src/app/p", "src/app/payslip", "src/app/actions/hiring.ts", "src/lib/hiring.ts", "src/app/actions/dayreport.ts", "src/lib/health.ts", "src/lib/templates.ts", "src/lib/repeat.ts", "src/app/cal", "src/app/actions/kudos.ts",
];
const walk = (p: string): string[] => (statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walk(join(p, f))) : /\.tsx?$/.test(p) ? [p] : []);

/** All English strings passed to t(), tr() or k() in the back office, plus the label tables. */
export function adminKeys() {
  const keys = new Set<string>();
  for (const f of FILES.flatMap((p) => walk(join(ROOT, p)))) {
    for (const m of readFileSync(f, "utf8").matchAll(/\b(?:t|tr|k)\(\s*("(?:[^"\\]|\\.)*")/g)) keys.add(JSON.parse(m[1]));
  }
  const tables = [C.ROLE_LABEL, C.SIDE_LABEL, C.TASK_STATUS_LABEL, C.PRIORITY_LABEL, C.LEAD_STAGE_LABEL, C.INVOICE_STATUS_LABEL, C.GOAL_STATUS_LABEL, C.PROJECT_STATUS_LABEL, C.POST_STATUS_LABEL];
  tables.forEach((tb) => Object.values(tb).forEach((v) => keys.add(v)));
  Object.values(C.DAILY_CHECKLIST).flat().forEach((v) => keys.add(v!));
  C.SERVICES.forEach((s) => keys.add(s.label));
  Object.values(C.STAGES).flat().forEach((v) => keys.add(v));
  [...C.EXPENSE_CATEGORIES, ...C.INCOME_CATEGORIES, ...C.PAYMENT_METHODS].forEach((v) => keys.add(v));
  [...C.EXPENSE_CATEGORIES, ...C.INCOME_CATEGORIES, ...C.PAYMENT_METHODS, ...C.POST_FORMATS].forEach((v) => keys.add(v));
  return [...keys].sort();
}

