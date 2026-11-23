"use client";
import { useState } from "react";

/** Shows the private calendar link with copy and "add to phone" buttons. */
export function CalendarLink({ url, t }: { url: string; t: { copy: string; copied: string; add: string } }) {
  const [done, setDone] = useState(false);
  const webcal = url.replace(/^https?:\/\//, "webcal://");
  return (
    <div className="grid gap-2">
      <input readOnly value={url} className="input text-xs" dir="ltr" aria-label="Calendar link" onFocus={(e) => e.currentTarget.select()} />
      <div className="flex flex-wrap gap-2">
        <a href={webcal} className="btn-o btn-sm">{t.add}</a>
        <button type="button" className="btn-ghost btn-sm" onClick={() => navigator.clipboard?.writeText(url).then(() => setDone(true))}>{done ? t.copied : t.copy}</button>
      </div>
    </div>
  );
}
