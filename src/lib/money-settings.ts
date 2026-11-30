import "server-only";
import { db } from "./db";

export type MoneySettings = { openingCash: number; openingDate: string; taxPct: number; termsDays: number; lateFeePct: number; bankNote: string };
const DEFAULTS: MoneySettings = { openingCash: 0, openingDate: `${new Date().getFullYear()}-01-01`, taxPct: 0, termsDays: 14, lateFeePct: 0, bankNote: "" };

/** Owner's money settings, with safe defaults for anything not set yet. */
export async function moneySettings(): Promise<MoneySettings> {
  const rows = await db.setting.findMany({ where: { key: { startsWith: "money." } } });
  const get = (k: keyof MoneySettings) => rows.find((r) => r.key === `money.${k}`)?.value;
  const num = (k: keyof MoneySettings) => { const v = Number(get(k)); return get(k) != null && Number.isFinite(v) ? v : (DEFAULTS[k] as number); };
  const date = get("openingDate");
  return {
    openingCash: num("openingCash"), openingDate: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : DEFAULTS.openingDate,
    taxPct: num("taxPct"), termsDays: num("termsDays"), lateFeePct: num("lateFeePct"), bankNote: get("bankNote") ?? "",
  };
}

export async function saveMoneySettings(s: MoneySettings) {
  await db.$transaction(Object.entries(s).map(([k, v]) => db.setting.upsert({ where: { key: `money.${k}` }, create: { key: `money.${k}`, value: String(v) }, update: { value: String(v) } })));
}
