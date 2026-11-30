import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Contact \u00b7 Shoshi";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return ogCard({ kicker: "Contact", title: "Talk to Shoshi", sub: "Call, WhatsApp or write. We answer within one working day.", accent: "orange" });
}
