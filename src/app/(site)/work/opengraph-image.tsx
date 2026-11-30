import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Our work \u00b7 Shoshi";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return ogCard({ kicker: "Our work", title: "Work we are proud of", sub: "Videos, brands, websites and apps for real clients.", accent: "orange" });
}
