"use client";
import { useState } from "react";

const BLOCKED = /\.(exe|bat|cmd|com|msi|sh|ps1|js|mjs|html?|xhtml|php|jar|scr|vbs|dll|apk)$/i;

/** File picker that refuses files the server would reject, before they upload. */
export function FileInput({ maxMb = 50, className = "text-sm", ...rest }: { maxMb?: number } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [warn, setWarn] = useState("");
  return (
    <span className="inline-flex flex-col gap-1">
      <input
        type="file"
        className={className}
        {...rest}
        onChange={(e) => {
          const bad = [...(e.target.files ?? [])].filter((f) => f.size > maxMb * 1024 * 1024 || BLOCKED.test(f.name));
          if (bad.length) {
            setWarn(`${bad.map((f) => f.name).join(", ")}: too big (max ${maxMb} MB) or not allowed. Send big videos as a link.`);
            e.target.value = "";
          } else setWarn("");
        }}
      />
      {warn && <span className="text-xs font-semibold text-bad">{warn}</span>}
    </span>
  );
}
