import { SHOW_PACKAGES, SHOW_WORK } from "@/lib/site-flags";
import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const langs = (u: string) => ({ languages: { en: `${u}?lang=en`, ckb: `${u}?lang=ku`, ar: `${u}?lang=ar` } });

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  const pages = ["", "/production", "/dev", ...(SHOW_PACKAGES ? ["/packages"] : []), ...(SHOW_WORK ? ["/work"] : []), "/about", "/contact", "/quote", "/careers"];
  const work = await db.portfolioItem.findMany({ where: { slug: { not: null } }, select: { slug: true, createdAt: true } });
  return [
    ...pages.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7, alternates: langs(`${base}${p || "/"}`) })),
    ...(SHOW_WORK ? work : []).map((w) => ({ url: `${base}/work/${w.slug}`, lastModified: w.createdAt, changeFrequency: "monthly" as const, priority: 0.5, alternates: langs(`${base}/work/${w.slug}`) })),
  ];
}
