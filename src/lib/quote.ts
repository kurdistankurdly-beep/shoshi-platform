// Instant price range for the public quote calculator. Prices are in USD.
export const QUOTE_SERVICES = [
  { key: "reels", side: "PRODUCTION", label: { en: "Reels", ku: "ڕیڵ", ar: "ريلز" }, unit: 125, per: "reel" },
  { key: "shoot", side: "PRODUCTION", label: { en: "Shoot day", ku: "ڕۆژی وێنەگرتن", ar: "يوم تصوير" }, unit: 400, per: "day" },
  { key: "design", side: "PRODUCTION", label: { en: "Design pack", ku: "پاکێجی دیزاین", ar: "حزمة تصميم" }, unit: 15, per: "design" },
  { key: "event", side: "PRODUCTION", label: { en: "Event coverage", ku: "داپۆشینی بۆنە", ar: "تغطية مناسبة" }, unit: 350, per: "event" },
  { key: "website", side: "DEV", label: { en: "Website", ku: "ماڵپەڕ", ar: "موقع" }, unit: 120, per: "page" },
  { key: "system", side: "DEV", label: { en: "Business system", ku: "سیستەمی کار", ar: "نظام أعمال" }, unit: 500, per: "module" },
  { key: "app", side: "DEV", label: { en: "Mobile app", ku: "ئەپی مۆبایل", ar: "تطبيق جوال" }, unit: 900, per: "screen group" },
] as const;

export const QUOTE_EXTRAS = [
  { key: "drone", label: { en: "Drone", ku: "درۆن", ar: "درون" }, price: 120 },
  { key: "subs", label: { en: "Subtitles KU/AR/EN", ku: "ژێرنووس", ar: "ترجمة" }, price: 90 },
  { key: "rush", label: { en: "Rush delivery", ku: "گەیاندنی خێرا", ar: "تسليم سريع" }, price: 150 },
  { key: "ads", label: { en: "Ads management", ku: "بەڕێوەبردنی ڕیکلام", ar: "إدارة الإعلانات" }, price: 200 },
  { key: "hosting", label: { en: "1 year hosting", ku: "هۆستینگی ساڵێک", ar: "استضافة سنة" }, price: 120 },
] as const;

export function quoteRange(service: string, qty: number, extras: string[]) {
  const s = QUOTE_SERVICES.find((x) => x.key === service) ?? QUOTE_SERVICES[0];
  const q = Math.max(1, Math.min(50, Math.round(qty)));
  // Volume discount: 5% off per extra unit, at most 25%.
  const discount = Math.min(0.25, (q - 1) * 0.05);
  const base = s.unit * q * (1 - discount);
  const ext = QUOTE_EXTRAS.filter((e) => extras.includes(e.key)).reduce((a, e) => a + e.price, 0);
  const total = base + ext;
  const round = (n: number) => Math.round(n / 10) * 10;
  return { low: round(total * 0.9), high: round(total * 1.15), side: s.side };
}

/** The WhatsApp message for a quote request, in the visitor's language. */
export function quoteMessage(
  q: { msg: string; estimate: string; nameL: string; phoneL: string; units: Record<string, string> },
  locale: "en" | "ku" | "ar", service: string, qty: number, extras: string[], name: string, phone: string,
) {
  const s = QUOTE_SERVICES.find((x) => x.key === service) ?? QUOTE_SERVICES[0];
  const r = quoteRange(service, qty, extras);
  const ext = QUOTE_EXTRAS.filter((e) => extras.includes(e.key)).map((e) => e.label[locale]);
  return [
    q.msg,
    `• ${s.label[locale]}: ${qty} ${q.units[s.key] ?? ""}`.trim(),
    ...ext.map((e) => `• ${e}`),
    `${q.estimate}: $${r.low.toLocaleString("en-US")} – $${r.high.toLocaleString("en-US")}`,
    name.trim() && `${q.nameL}: ${name.trim()}`,
    phone.trim() && `${q.phoneL}: ${phone.trim()}`,
  ].filter(Boolean).join("\n");
}
