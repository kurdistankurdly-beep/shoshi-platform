import type { PortfolioItem } from "@prisma/client";
import { Art } from "@/components/Art";

const BORDER: Record<string, string> = { teal: "border-teal", orange: "border-orange", yellow: "border-yellow" };
const TILT = ["", "rotate-[1.5deg]", "-rotate-[1.2deg]", ""];

export function WorkTile({ item, i = 0 }: { item: PortfolioItem; i?: number }) {
  return (
    <figure className={`relative flex aspect-[4/5] items-end overflow-hidden rounded-[30px_22px_34px_24px] border-4 p-3.5 ${BORDER[item.color] ?? "border-teal"} ${TILT[i % 4]}`}>
      <Art kind={item.category} color={item.color} className="absolute inset-0 h-full w-full" />
      <figcaption className="relative rounded-2xl bg-white px-3 py-1.5 text-[13px] font-bold">
        {item.title}
        {item.client && <span className="block text-[11px] font-semibold text-ink-2">{item.client}</span>}
      </figcaption>
    </figure>
  );
}
