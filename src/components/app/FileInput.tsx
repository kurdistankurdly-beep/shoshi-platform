"use client";
import { useState } from "react";

const WARN: Record<string, string> = {
  en: "{f}: too big (max {mb} MB) or not allowed. Send big videos as a link.",
  ku: "{f}: زۆر گەورەیە (زۆرترین {mb} MB) یان ڕێگەپێدراو نییە. ڤیدیۆی گەورە وەک لینک بنێرە.",
  ar: "{f}: كبير جداً (الحد {mb} MB) أو غير مسموح. أرسل الفيديوهات الكبيرة كرابط.",
};
const lang = () => document.cookie.match(/(?:^|; )lang=(en|ku|ar)/)?.[1] ?? "en";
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
            setWarn(WARN[lang()].replace("{f}", bad.map((f) => f.name).join(", ")).replace("{mb}", String(maxMb)));
            e.target.value = "";
          } else setWarn("");
        }}
      />
      {warn && <span className="text-xs font-semibold text-bad">{warn}</span>}
    </span>
  );
}
