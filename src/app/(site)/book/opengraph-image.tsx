import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Book a free call \u00b7 Shoshi";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return ogCard({ kicker: "Free call", title: "Book a free 20 minute call", sub: "Pick a time and we call you about your project.", accent: "yellow" });
}
