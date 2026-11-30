import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Careers \u00b7 Shoshi";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return ogCard({ kicker: "Careers", title: "Join the Shoshi team", sub: "Videographers, editors, designers and developers.", accent: "orange" });
}
