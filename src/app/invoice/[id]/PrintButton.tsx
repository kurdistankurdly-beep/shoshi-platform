"use client";
export function PrintButton() {
  return <button onClick={() => window.print()} className="btn-o btn-sm">Print or save PDF</button>;
}
