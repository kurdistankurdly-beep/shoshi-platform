"use client";
import { useFormStatus } from "react-dom";

const SAVING: Record<string, string> = { en: "Saving…", ku: "پاشەکەوت دەکرێت…", ar: "جارٍ الحفظ…" };
const lang = () => (typeof document !== "undefined" && document.cookie.match(/(?:^|; )lang=(en|ku|ar)/)?.[1]) || "en";

export function Submit({ children, className = "btn-o btn-sm", pending }: { children: React.ReactNode; className?: string; pending?: string }) {
  const { pending: p } = useFormStatus();
  // The "saving" text only shows after a click, so reading the cookie here cannot cause a hydration mismatch.
  return <button className={className} disabled={p}>{p ? pending ?? SAVING[lang()] : children}</button>;
}
