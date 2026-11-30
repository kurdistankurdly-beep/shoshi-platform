import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "About us \u00b7 Shoshi";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return ogCard({ kicker: "About us", title: "One team, two sides", sub: "Production and development under one roof in Erbil.", accent: "teal" });
}
