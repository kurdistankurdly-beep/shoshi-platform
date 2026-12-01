"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/** A thin bar in the brand colours across the top while the next office or portal page opens, so every click answers at once. */
export function NavProgress() {
  const path = usePathname();
  const [on, setOn] = useState(false);
  useEffect(() => setOn(false), [path]);
  useEffect(() => {
    let stop: ReturnType<typeof setTimeout> | undefined;
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      setOn(true); clearTimeout(stop); stop = setTimeout(() => setOn(false), 10_000);
    };
    document.addEventListener("click", onClick, true);
    return () => { document.removeEventListener("click", onClick, true); clearTimeout(stop); };
  }, []);
  return <div aria-hidden className={`nav-progress ${on ? "on" : ""}`} />;
}
