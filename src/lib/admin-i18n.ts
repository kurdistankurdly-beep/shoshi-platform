import "server-only";
import { cache } from "react";
import { getLocale } from "./i18n";
import { ADMIN_AR, ADMIN_KU, translate, type Vars } from "./admin-dict";

/**
 * Back-office text in the staff member's language (English, Kurdish or Arabic, from the lang cookie).
 * Strings are written in English in the code and looked up in the Kurdish and Arabic tables; any missing
 * entry falls back to English, and a unit test checks that every back-office text has both.
 */
export const getAdminT = cache(async () => {
  const locale = await getLocale();
  const dict = locale === "ku" ? ADMIN_KU : locale === "ar" ? ADMIN_AR : null;
  const t = (s: string, vars?: Vars) => translate(dict, s, vars);
  const tag = locale === "ku" ? "ckb-IQ" : locale === "ar" ? "ar-IQ" : "en-GB";
  const fmt = (d: Date | string | null | undefined, o: Intl.DateTimeFormatOptions) =>
    d ? new Date(d).toLocaleString(tag, { ...o, numberingSystem: "latn" }) : "—";
  return {
    t,
    locale,
    dir: (locale === "en" ? "ltr" : "rtl") as "ltr" | "rtl",
    day: (d?: Date | string | null) => fmt(d, { day: "numeric", month: "short" }),
    dayFull: (d?: Date | string | null) => fmt(d, { day: "numeric", month: "short", year: "numeric" }),
    dateTime: (d?: Date | string | null) => fmt(d, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    time: (d?: Date | string | null) => fmt(d, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    hours: (min: number) => `${(min / 60).toFixed(1)} ${t("h")}`,
    weekday: (d?: Date | string | null, weekday: "short" | "long" = "short") => fmt(d, { weekday }),
    longDay: (d?: Date | string | null) => fmt(d, { weekday: "long", day: "numeric", month: "long" }),
    month: (d?: Date | string | null, month: "short" | "long" = "long", year = true) => fmt(d, { month, ...(year ? { year: "numeric" } : {}) }),
  };
});

export type AdminT = Awaited<ReturnType<typeof getAdminT>>;
