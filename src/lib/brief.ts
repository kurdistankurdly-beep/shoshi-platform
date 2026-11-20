// AI brief helper. Turns a client's free-text idea into a structured brief and a price range.
// Works offline with simple rules. If ANTHROPIC_API_KEY is set later, this can be upgraded to
// call Claude, which understands Kurdish and Arabic text much better.
import { quoteRange } from "./quote";

type Brief = { service: string; side: "PRODUCTION" | "DEV"; text: string; low: number; high: number };

const RULES: { re: RegExp; service: string; quote: string; qty: number; side: "PRODUCTION" | "DEV" }[] = [
  { re: /reel|tiktok|instagram|story|short|ڕیڵ|ريل/i, service: "montage", quote: "reels", qty: 2, side: "PRODUCTION" },
  { re: /wedding|event|party|conference|بۆنە|حفل|زفاف/i, service: "video", quote: "event", qty: 1, side: "PRODUCTION" },
  { re: /logo|brand|identity|menu|poster|design|لۆگۆ|دیزاین|شعار|تصميم/i, service: "design", quote: "design", qty: 12, side: "PRODUCTION" },
  { re: /photo|shoot|video|film|ad\b|commercial|ڤیدیۆ|وێنە|فيديو|تصوير/i, service: "video", quote: "shoot", qty: 1, side: "PRODUCTION" },
  { re: /app|android|ios|mobile|ئەپ|تطبيق/i, service: "app", quote: "app", qty: 2, side: "DEV" },
  { re: /system|dashboard|account|stock|booking|crm|سیستەم|نظام/i, service: "system", quote: "system", qty: 3, side: "DEV" },
  { re: /website|site|store|shop|web|ماڵپەڕ|موقع|متجر/i, service: "web", quote: "website", qty: 5, side: "DEV" },
  { re: /camera|device|iot|screen|network|hardware|کامێرا|جهاز|شبكة/i, service: "hardware", quote: "system", qty: 2, side: "DEV" },
];

const LINES: Record<string, string[]> = {
  montage: ["Format: 15 to 30 second vertical video (9:16) for Instagram and TikTok", "Shoot: half a day at your location, close-ups and people", "Edit: music, captions in Kurdish and English, your logo at the end"],
  video: ["Format: one main video plus 3 short cut-downs for social media", "Shoot: 1 day with a team of 2, lights and sound", "Edit: colour grading, music, subtitles"],
  design: ["Deliverables: designs in all social sizes plus print files", "Style: follows your brand kit (colours, fonts, logo)", "Changes: 2 rounds included"],
  web: ["Pages: home, about, services, gallery, contact", "Languages: Kurdish, Arabic and English", "Includes: works on phones, Google setup, WhatsApp button"],
  app: ["Platforms: iPhone and Android", "First version: login, main screens, notifications", "Includes: admin dashboard for your team"],
  system: ["Modules: dashboard, records, reports, staff roles", "Access: web on any device", "Includes: training and 1 month support"],
  hardware: ["Survey: we visit and measure your place", "Install: devices, cabling and setup", "Includes: training and a maintenance plan"],
};

export function makeBrief(body: string, sideHint?: string): Brief {
  const rule =
    RULES.find((r) => r.re.test(body) && (!sideHint || r.side === sideHint)) ??
    RULES.find((r) => r.re.test(body)) ??
    (sideHint === "DEV" ? RULES[6] : RULES[0]);
  const extras: string[] = [];
  if (/drone|درۆن|درون/i.test(body)) extras.push("drone");
  if (/kurdish|arabic|subtitle|ژێرنووس|ترجمة/i.test(body)) extras.push("subs");
  if (/urgent|asap|tomorrow|خێرا|عاجل/i.test(body)) extras.push("rush");
  const r = quoteRange(rule.quote, rule.qty, extras);
  const text = [
    `Service: ${rule.service}`,
    ...LINES[rule.service],
    extras.length ? `Extras: ${extras.join(", ")}` : null,
    `Estimated price: $${r.low} to $${r.high}`,
  ]
    .filter(Boolean)
    .join("\n");
  return { service: rule.service, side: rule.side, text, low: r.low, high: r.high };
}
