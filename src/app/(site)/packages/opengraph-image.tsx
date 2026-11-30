import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Packages and offers \u00b7 Shoshi";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return ogCard({ kicker: "Packages", title: "Clear prices, no surprises", sub: "Monthly and one-off packages for production and dev.", accent: "yellow" });
}
