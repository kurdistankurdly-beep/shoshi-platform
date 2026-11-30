"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./Icon";

export type JumpItem = { href: string; label: string; group: string; icon?: string };
export type JumpText = { placeholder: string; searchAll: string; none: string; close: string };

const norm = (s: string) => s.toLocaleLowerCase().normalize("NFKD").replace(/[ً-ٟ̀-ͯ]/g, "");

/**
 * Quick jump: press Ctrl+K (or ⌘K, or "/") anywhere in the office or portal, type a few letters,
 * press Enter. Opens any page or quick action, or searches everything for what you typed.
 */
export function CommandMenu({ items, search, text }: { items: JumpItem[]; search?: string; text: JumpText }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setQ(""); setAt(0); setOpen((o) => !o); }
      else if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); setQ(""); setAt(0); setOpen(true); }
    };
    const onOpen = () => { setQ(""); setAt(0); setOpen(true); };
    addEventListener("keydown", onKey);
    addEventListener("shoshi:jump", onOpen);
    return () => { removeEventListener("keydown", onKey); removeEventListener("shoshi:jump", onOpen); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => input.current?.focus());
    const html = document.documentElement; const prev = html.style.overflow; html.style.overflow = "hidden";
    return () => { cancelAnimationFrame(id); html.style.overflow = prev; };
  }, [open]);

  const shown = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    const hits = words.length ? items.filter((i) => { const s = norm(`${i.label} ${i.group}`); return words.every((w) => s.includes(w)); }) : items;
    const rows = hits.map((i) => ({ ...i, kind: "page" as const }));
    if (search && q.trim()) rows.push({ href: `${search}?q=${encodeURIComponent(q.trim())}`, label: text.searchAll.replace("{q}", q.trim()), group: "", icon: "search", kind: "page" });
    return rows;
  }, [q, items, search, text.searchAll]);

  useEffect(() => { setAt((a) => Math.min(a, Math.max(0, shown.length - 1))); }, [shown.length]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-i="${at}"]`)?.scrollIntoView({ block: "nearest" }); }, [at]);

  if (!open) return null;
  const go = (href: string) => { setOpen(false); setQ(""); router.push(href); };
  let lastGroup = "";
  return (
    <div className="jump fixed inset-0 z-[70] flex items-start justify-center bg-ink/45 px-3 pt-[12vh] print:hidden" onMouseDown={() => setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label={text.placeholder} className="jump-box w-full max-w-lg overflow-hidden rounded-2xl border-2 border-ink bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <Icon name="search" size={18} />
          <input
            ref={input} value={q} placeholder={text.placeholder} aria-label={text.placeholder}
            role="combobox" aria-expanded="true" aria-controls="jump-list" aria-activedescendant={shown.length ? `jump-${at}` : undefined}
            className="h-14 w-full bg-transparent text-base !outline-none placeholder:text-ink-2"
            onChange={(e) => { setQ(e.target.value); setAt(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setAt((a) => (a + 1) % Math.max(1, shown.length)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setAt((a) => (a - 1 + shown.length) % Math.max(1, shown.length)); }
              else if (e.key === "Enter" && shown[at]) { e.preventDefault(); go(shown[at].href); }
              else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
            }}
          />
          <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-line px-1.5 py-0.5 text-[11px] font-bold text-ink-2 hover:border-ink" aria-label={text.close}>Esc</button>
        </div>
        <ul ref={list} id="jump-list" role="listbox" className="max-h-[56vh] overflow-y-auto p-2">
          {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-ink-2">{text.none}</li>}
          {shown.map((r, i) => {
            const head = r.group && r.group !== lastGroup ? r.group : null;
            if (r.group) lastGroup = r.group;
            return (
              <li key={r.href + i} role="presentation">
                {head && <div className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-ink-2">{head}</div>}
                <button
                  type="button" id={`jump-${i}`} data-i={i} role="option" aria-selected={i === at}
                  onMouseMove={() => setAt(i)} onClick={() => go(r.href)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm font-semibold ${i === at ? "bg-ink text-white" : "text-ink"}`}
                >
                  <Icon name={r.icon ?? "more"} size={18} />
                  <span className="min-w-0 flex-1 truncate">{r.label}</span>
                  {i === at && <span className="text-xs opacity-70" aria-hidden>↵</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** The small "Ctrl K" button shown beside the search box; opens the quick jump menu. */
export function JumpHint({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => dispatchEvent(new Event("shoshi:jump"))} title={label} aria-label={label}
      className="jump-hint shrink-0 rounded-md border border-[#3a444a] px-1.5 py-0.5 text-[10px] font-bold text-[#9aa6ad] hover:border-[#9aa6ad] hover:text-white">
      Ctrl K
    </button>
  );
}
