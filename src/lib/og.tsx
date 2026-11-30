import { ImageResponse } from "next/og";
import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";

/* Montserrat (the site's font, SIL Open Font License) so share cards use real bold weights. */
let fonts: Promise<{ name: string; data: Buffer; weight: 700 | 900; style: "normal" }[]> | undefined;
export function ogFonts() {
  fonts ??= Promise.all(
    ([["Bold", 700], ["Black", 900]] as const).map(async ([f, weight]) => ({
      name: "Montserrat", weight, style: "normal" as const,
      data: await readFile(path.join(process.cwd(), "src/assets", `Montserrat-${f}.ttf`)),
    })),
  );
  return fonts;
}

export const OG_SIZE = { width: 1200, height: 630 };
const COLORS = { teal: "#4BB8D0", orange: "#E8622C", yellow: "#F5C842" } as const;
type Accent = keyof typeof COLORS;

/* Minimal link preview card shared by every page: logo blocks, a kicker, the page title and one line. */
export async function ogCard({ kicker, title, sub, accent = "teal" }: { kicker: string; title: string; sub?: string; accent?: Accent }) {
  const c = COLORS[accent];
  const grid = "linear-gradient(#eef5f7 2px, transparent 2px), linear-gradient(90deg, #eef5f7 2px, transparent 2px)";
  const long = title.length > 34;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#fff", backgroundImage: grid, backgroundSize: "48px 48px", position: "relative", fontFamily: "Montserrat" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 24, background: c }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 84px 56px 96px", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {["S", "H", "O", "S", "H", "I"].map((l, i) => (
              <div key={i} style={{ width: 44, height: 56, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 34, fontWeight: 900, background: [COLORS.teal, COLORS.orange, COLORS.yellow][i % 3], borderRadius: 10 }}>{l}</div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 26, fontWeight: 800, letterSpacing: 3, color: c === COLORS.yellow ? "#b8860b" : c }}>{kicker.toUpperCase()}</div>
            <div style={{ display: "flex", marginTop: 14, fontSize: long ? 64 : 80, fontWeight: 900, lineHeight: 1.05, letterSpacing: -1.5, color: "#1f2428", maxWidth: 1000 }}>{title}</div>
            <div style={{ display: "flex", marginTop: 22, width: 120, height: 10, borderRadius: 10, background: c }} />
            {sub && <div style={{ display: "flex", marginTop: 22, fontSize: 30, fontWeight: 700, color: "#5b6670", maxWidth: 980, lineHeight: 1.3 }}>{sub}</div>}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, fontWeight: 700, color: "#8a959e" }}>
            <span>Production · Dev</span>
            <span>Erbil, Kurdistan</span>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await ogFonts() },
  );
}

/* Page metadata with matching share title and text, keeping the site-wide share settings. */
export function pageMeta(title: string, description: string): Metadata {
  const full = `${title} · Shoshi`;
  return {
    title,
    description,
    openGraph: { type: "website", siteName: "Shoshi", title: full, description, locale: "en_US", alternateLocale: ["ckb_IQ", "ar_IQ"] },
    twitter: { card: "summary_large_image", title: full, description },
  };
}
