"use client";
import { useFormStatus } from "react-dom";

export function Submit({ children, className = "btn-o btn-sm", pending = "Saving…" }: { children: React.ReactNode; className?: string; pending?: string }) {
  const { pending: p } = useFormStatus();
  return <button className={className} disabled={p}>{p ? pending : children}</button>;
}
