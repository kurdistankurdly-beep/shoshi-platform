import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Dev: software, web, apps, hardware \u00b7 Shoshi";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return ogCard({ kicker: "Shoshi Dev", title: "Websites, apps and systems", sub: "Software, web, mobile apps and hardware, built and looked after.", accent: "teal" });
}
