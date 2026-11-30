"use client";
import { useEffect, useRef } from "react";

/**
 * A tucked-away "Add …" form: a button that opens a full-width card, so lists and tables keep the
 * whole page width. Opens by itself when the page is opened with its #id (from the quick menus).
 */
export function AddPanel({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const check = () => { if (location.hash === `#${id}` && ref.current) { ref.current.open = true; ref.current.querySelector<HTMLElement>("input,select,textarea")?.focus(); } };
    check();
    addEventListener("hashchange", check);
    return () => removeEventListener("hashchange", check);
  }, [id]);
  return (
    <details ref={ref} id={id} className="add-panel group mb-5 scroll-mt-6">
      <summary className="btn-o btn-sm inline-flex cursor-pointer list-none items-center gap-1.5 [&::-webkit-details-marker]:hidden">
        <span className="text-base leading-none transition-transform group-open:rotate-45" aria-hidden>+</span>{label}
      </summary>
      <div className="add-body card mt-3">{children}</div>
    </details>
  );
}
