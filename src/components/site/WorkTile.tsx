import type { PortfolioItem } from "@prisma/client";
import Link from "next/link";
import { Art } from "@/components/Art";

const BORDER: Record<string, string> = { teal: "border-teal", orange: "border-orange", yellow: "border-yellow" };
const TILT = ["", "rotate-[1.5deg]", "-rotate-[1.2deg]", ""];

export function WorkTile({ item, i = 0 }: { item: PortfolioItem; i?: number }) {
  const tile = (
    <figure style={{ "--d": `${(i % 4) * 0.08}s` } as React.CSSProperties} className={`reveal zoom-art tilt3d relative flex aspect-[4/5] items-end overflow-hidden rounded-[30px_22px_34px_24px] border-4 p-3.5 transition-transform ${BORDER[item.color] ?? "border-teal"} ${TILT[i % 4]} ${item.slug ? "group-hover:-translate-y-1 group-hover:rotate-0" : ""}`}>
      <Art kind={item.category} color={item.color} className="absolute inset-0 h-full w-full" />
      <figcaption className="relative rounded-2xl bg-white px-3 py-1.5 text-[13px] font-bold shadow-sm transition-transform duration-300 group-hover:-translate-y-1">
        {item.title}
        {item.client && <span className="block text-[11px] font-semibold text-ink-2">{item.client}</span>}
      </figcaption>
    </figure>
  );
  return item.slug ? <Link href={`/work/${item.slug}`} className="group block">{tile}</Link> : tile;
}
