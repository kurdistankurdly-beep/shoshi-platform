"use client";
export function PrintButton({ label = "Print or save PDF" }: { label?: string }) {
  return <button onClick={() => window.print()} className="btn-o btn-sm">{label}</button>;
}
