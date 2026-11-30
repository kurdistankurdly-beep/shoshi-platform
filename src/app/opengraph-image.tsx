import { ImageResponse } from "next/og";
import { ogFonts } from "@/lib/og";

export const alt = "Shoshi · Production and Dev";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/* Social share card (WhatsApp, Facebook, X): brand grid, rails and the slogan. */
export default async function OgImage() {
  const grid = "linear-gradient(#e3eef1 2px, transparent 2px), linear-gradient(90deg, #e3eef1 2px, transparent 2px)";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#fff", backgroundImage: grid, backgroundSize: "48px 48px", position: "relative", fontFamily: "Montserrat" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 28, background: "#4BB8D0" }} />
        <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 28, background: "#E8622C" }} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: "100%", fontWeight: 900 }}>
          <div style={{ display: "flex", gap: 10, marginBottom: 30 }}>
            {["S", "H", "O", "S", "H", "I"].map((l, i) => (
              <div key={i} style={{ width: 70, height: 90, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 60, background: ["#4BB8D0", "#E8622C", "#F5C842"][i % 3], borderRadius: 14 }}>{l}</div>
            ))}
          </div>
          <div style={{ fontSize: 44, color: "#E8622C" }}>Get People</div>
          <div style={{ fontSize: 120, color: "#4BB8D0", lineHeight: 1 }}>TALKING</div>
          <div style={{ fontSize: 50, color: "#E8622C", borderBottom: "14px solid #F5C842", lineHeight: 1.1 }}>About your Brand</div>
          <div style={{ marginTop: 28, fontSize: 28, color: "#1f2428", fontWeight: 600 }}>Video · Montage · Design · Web · Apps · Systems</div>
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
