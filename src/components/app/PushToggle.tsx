"use client";
import { useEffect, useState } from "react";
import { removePush, savePush } from "@/app/actions/push";

export type PushText = Record<"title" | "sub" | "on" | "off" | "isOn" | "blocked" | "unsupported" | "iphone", string>;

const key = (b64: string) => {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

/** "Get notifications on this phone": asks the browser, then saves the subscription on the account. */
export function PushToggle({ publicKey, t }: { publicKey: string; t: PushText }) {
  const [state, setState] = useState<"loading" | "on" | "off" | "blocked" | "unsupported" | "iphone">("loading");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const ios = /iPhone|iPad/.test(navigator.userAgent) && !(window.matchMedia("(display-mode: standalone)").matches);
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setState(ios ? "iphone" : "unsupported");
      if (Notification.permission === "denied") return setState("blocked");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  const turnOn = async () => {
    setBusy(true);
    try {
      if ((await Notification.requestPermission()) !== "granted") { setState("blocked"); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(publicKey) }));
      setState((await savePush(JSON.stringify(sub))) ? "on" : "off");
    } catch { setState("unsupported"); } finally { setBusy(false); }
  };
  const turnOff = async () => {
    setBusy(true);
    try {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (sub) { await removePush(sub.endpoint); await sub.unsubscribe(); }
      setState("off");
    } finally { setBusy(false); }
  };

  if (state === "loading") return null;
  return (
    <div className="card mb-4 flex flex-wrap items-center gap-3">
      <div className="min-w-48 flex-1">
        <b className="text-sm">{t.title}</b>
        <p className="text-xs text-ink-2">{state === "on" ? t.isOn : state === "blocked" ? t.blocked : state === "unsupported" ? t.unsupported : state === "iphone" ? t.iphone : t.sub}</p>
      </div>
      {state === "off" && <button className="btn-o btn-sm" disabled={busy} onClick={turnOn}>{t.on}</button>}
      {state === "on" && <button className="btn-ghost btn-sm" disabled={busy} onClick={turnOff}>{t.off}</button>}
    </div>
  );
}
