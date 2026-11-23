"use client";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Shows "Install app" when the browser allows it; on iPhone it explains Add to Home Screen. */
export function InstallButton({ className = "", label = "Install app", icon = false }: { className?: string; label?: string; icon?: boolean }) {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [hint, setHint] = useState(false);
  const [installed, setInstalled] = useState(true);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
    setInstalled(!!standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const on = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    const done = () => setInstalled(true);
    addEventListener("beforeinstallprompt", on);
    addEventListener("appinstalled", done);
    return () => { removeEventListener("beforeinstallprompt", on); removeEventListener("appinstalled", done); };
  }, []);

  if (installed || (!evt && !ios)) return null;
  return (
    <div className="relative">
      <button
        type="button"
        className={className}
        onClick={async () => {
          if (evt) { await evt.prompt(); await evt.userChoice; setEvt(null); } else setHint((h) => !h);
        }}
      >
        {icon && <Icon name="download" size={18} />}{label}
      </button>
      {hint && (
        <p className="absolute bottom-full z-50 mb-2 w-64 rounded-2xl bg-white p-3 text-sm text-ink shadow-xl">
          Tap the <b>Share</b> button in Safari, then <b>Add to Home Screen</b>.
        </p>
      )}
    </div>
  );
}
