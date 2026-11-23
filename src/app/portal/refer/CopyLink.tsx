"use client";
import { useState } from "react";

/** The invite link with a copy button. */
export function CopyLink({ url, copy, copied }: { url: string; copy: string; copied: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      <input readOnly value={url} dir="ltr" className="input min-w-0 flex-1 font-semibold" aria-label={url} onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="btn-k btn-sm" onClick={async () => { await navigator.clipboard?.writeText(url).catch(() => {}); setDone(true); setTimeout(() => setDone(false), 2000); }}>
        {done ? copied : copy}
      </button>
    </div>
  );
}
