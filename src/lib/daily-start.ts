// Starts the morning run inside the server: every 10 minutes it checks whether today's run is due.
// Set DAILY_JOBS=off to stop it (for example when an outside cron calls /api/cron/daily instead).
import { isRunTime } from "./daily-rules";

export function startDaily() {
  if (process.env.DAILY_JOBS === "off" || process.env.NEXT_PHASE === "phase-production-build") return;
  const hour = Number(process.env.DAILY_HOUR ?? 8);
  const tick = async () => {
    if (!isRunTime(new Date(), hour)) return;
    try {
      const { runDaily } = await import("./daily");
      const r = await runDaily();
      if (r.ran) console.log(`[daily] ${r.key}: ${r.newlyLate} invoices marked late, ${r.sent} reminders sent`);
    } catch (e) {
      console.error("[daily] failed", e);
    }
  };
  setTimeout(tick, 20_000).unref();
  setInterval(tick, 10 * 60_000).unref();
}
