"use client";
import { useRef, useState } from "react";

const WARN: Record<string, string> = {
  en: "{f}: too big (max {mb} MB) or not allowed. Send big videos as a link.",
  ku: "{f}: زۆر گەورەیە (زۆرترین {mb} MB) یان ڕێگەپێدراو نییە. ڤیدیۆی گەورە وەک لینک بنێرە.",
  ar: "{f}: كبير جداً (الحد {mb} MB) أو غير مسموح. أرسل الفيديوهات الكبيرة كرابط.",
};
const REMOVE: Record<string, string> = { en: "Remove", ku: "لابردن", ar: "إزالة" };
const lang = () => document.cookie.match(/(?:^|; )lang=(en|ku|ar)/)?.[1] ?? "en";
const BLOCKED = /\.(exe|bat|cmd|com|msi|sh|ps1|js|mjs|html?|xhtml|php|jar|scr|vbs|dll|apk)$/i;
const size = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/**
 * File picker as a drop box: click to choose, or drag files onto it. The chosen files show underneath
 * with their size and a button to take one out again. Files the server would refuse (too big, or a
 * type that is not allowed) are stopped here, before they upload. The words are in all three languages
 * and the page language picks one (CSS, see .fi-l), so the server and the browser draw the same thing.
 */
export function FileInput({ maxMb = 50, className = "", multiple, ...rest }: { maxMb?: number } & React.InputHTMLAttributes<HTMLInputElement>) {
  const input = useRef<HTMLInputElement>(null);
  const [warn, setWarn] = useState("");
  const [picked, setPicked] = useState<File[]>([]);
  const [over, setOver] = useState(false);

  const take = (list: File[]) => {
    const el = input.current;
    if (!el) return;
    const bad = list.filter((f) => f.size > maxMb * 1024 * 1024 || BLOCKED.test(f.name));
    const good = list.filter((f) => !bad.includes(f));
    setWarn(bad.length ? WARN[lang()].replace("{f}", bad.map((f) => f.name).join(", ")).replace("{mb}", String(maxMb)) : "");
    if (bad.length) {
      const dt = new DataTransfer();
      good.forEach((f) => dt.items.add(f));
      el.files = dt.files;
    }
    setPicked(good);
  };
  const drop = (i: number) => {
    const el = input.current;
    if (!el) return;
    const dt = new DataTransfer();
    picked.forEach((f, k) => k !== i && dt.items.add(f));
    el.files = dt.files;
    setPicked(picked.filter((_, k) => k !== i));
  };

  return (
    <span className={`fi ${className}`}>
      <span className={`fi-box ${over ? "over" : ""} ${picked.length ? "has" : ""}`}>
        <input
          ref={input}
          type="file"
          multiple={multiple}
          {...rest}
          onChange={(e) => take([...(e.target.files ?? [])])}
          onDragEnter={() => setOver(true)}
          onDragLeave={() => setOver(false)}
          onDrop={() => setOver(false)}
        />
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 15V4M7 9l5-5 5 5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
        <span className="fi-t">
          <b className="fi-l" data-l="en">{multiple ? "Choose files" : "Choose a file"}</b><b className="fi-l" data-l="ku">{multiple ? "فایل هەڵبژێرە" : "فایلێک هەڵبژێرە"}</b><b className="fi-l" data-l="ar">{multiple ? "اختر الملفات" : "اختر ملفاً"}</b>
          <small><span className="fi-l" data-l="en">or drag here · max {maxMb} MB</span><span className="fi-l" data-l="ku">یان ڕایبکێشە ئێرە · زۆرترین {maxMb} MB</span><span className="fi-l" data-l="ar">أو اسحبها هنا · الحد {maxMb} MB</span></small>
        </span>
      </span>
      {picked.length > 0 && (
        <span className="fi-list">
          {picked.map((f, i) => (
            <span key={`${f.name}-${i}`} className="fi-chip">
              <span className="truncate" dir="auto">{f.name}</span><small>{size(f.size)}</small>
              <button type="button" onClick={() => drop(i)} aria-label={`${REMOVE[lang()]} ${f.name}`}>×</button>
            </span>
          ))}
        </span>
      )}
      {warn && <span className="text-xs font-semibold text-bad">{warn}</span>}
    </span>
  );
}
