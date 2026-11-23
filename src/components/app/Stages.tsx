import type { Side } from "@prisma/client";
import { STAGES } from "@/lib/constants";

export function Stages({ side, stage, labels }: { side: Side; stage: number; labels?: string[] }) {
  const list = labels ?? STAGES[side];
  return (
    <ol className="my-2 flex">
      {list.map((s, i) => {
        const done = i < stage, now = i === stage;
        return (
          <li key={s} className={`relative flex-1 pt-7 text-center text-xs font-bold ${now ? "text-ink" : "text-ink-2"}`}>
            {i > 0 && <span className={`absolute end-1/2 top-3 h-[3px] w-full ${done || now ? "bg-teal" : "bg-line"}`} />}
            <span className={`absolute start-1/2 top-1.5 z-10 h-3.5 w-3.5 -translate-x-1/2 rounded-full rtl:translate-x-1/2 ${now ? "bg-orange shadow-[0_0_0_5px_var(--color-orange-l)]" : done ? "bg-teal" : "bg-line"}`} />
            {s}
          </li>
        );
      })}
    </ol>
  );
}
