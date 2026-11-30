import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Production: video, montage, design \u00b7 Shoshi";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return ogCard({ kicker: "Shoshi Production", title: "Video, montage and design", sub: "Shoots, edits, motion graphics and brand design.", accent: "orange" });
}
