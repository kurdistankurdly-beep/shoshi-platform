import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Get a quote \u00b7 Shoshi";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return ogCard({ kicker: "Get a quote", title: "Tell us what you need", sub: "A clear price within one working day.", accent: "teal" });
}
