import { db } from "@/lib/db";
import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Shoshi case study";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const w = await db.portfolioItem.findUnique({ where: { slug: (await params).slug } });
  const dev = w?.side === "DEV";
  return ogCard({
    kicker: `${dev ? "Shoshi Dev" : "Shoshi Production"}${w?.client ? ` · ${w.client}` : ""}`,
    title: w?.title ?? "Case study",
    sub: w?.summary ? (w.summary.length > 110 ? `${w.summary.slice(0, 107)}...` : w.summary) : undefined,
    accent: dev ? "teal" : "orange",
  });
}
