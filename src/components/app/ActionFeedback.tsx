"use client";
import { useEffect, useState } from "react";

const TEXT = {
  en: { saving: "Saving…", saved: "Saved", failed: "Could not save. Check your connection and try again.", sure: "Are you sure? This cannot be undone." },
  ku: { saving: "پاشەکەوت دەکرێت…", saved: "پاشەکەوت کرا", failed: "پاشەکەوت نەکرا. ئینتەرنێتەکەت بپشکنە و دووبارە هەوڵ بدەرەوە.", sure: "دڵنیایت؟ ئەمە ناگەڕێتەوە." },
  ar: { saving: "جارٍ الحفظ…", saved: "تم الحفظ", failed: "تعذّر الحفظ. تحقق من الاتصال وحاول مرة أخرى.", sure: "هل أنت متأكد؟ لا يمكن التراجع عن هذا." },
};
type State = "idle" | "saving" | "saved" | "failed";

/** The reply to a save names the row holding what the action returned ("a":"$@1"); true when that is an error message. */
function answeredWithError(body: string) {
  const ref = body.match(/^0:.*?"a":"\$@([0-9a-f]+)"/m)?.[1];
  if (!ref) return false;
  const row = body.match(new RegExp(`^${ref}:(.*)$`, "m"))?.[1] ?? "";
  return /"error":"[^"]/.test(row);
}

/**
 * One quiet status pill for every save in the office and portal: "Saving…" while a form is sent,
 * "Saved" when it is done, or a clear message if it failed. Buttons are locked while their form is
 * being sent (no double saves), and buttons marked data-confirm ask before deleting.
 */
export function ActionFeedback({ lang = "en" }: { lang?: string }) {
  const x = TEXT[(lang in TEXT ? lang : "en") as keyof typeof TEXT];
  const [state, setState] = useState<State>("idle");
  useEffect(() => {
    let open = 0, hide: ReturnType<typeof setTimeout> | undefined;
    const locked = new Set<HTMLButtonElement>();
    let last: { b: HTMLButtonElement; at: number } | null = null;
    // setTimeout keeps these updates out of the save's own transition, so "Saving…" shows at once.
    const show = (s: State, ms?: number) => { clearTimeout(hide); setTimeout(() => setState(s), 0); if (ms) hide = setTimeout(() => setState("idle"), ms); };
    const unlock = () => { locked.forEach((b) => { b.disabled = false; b.removeAttribute("aria-busy"); }); locked.clear(); };
    // Server actions are POST requests with a "Next-Action" header.
    const orig = window.fetch;
    window.fetch = async (input, init) => {
      const h = init?.headers;
      const isAction = !!h && (h instanceof Headers ? h.has("Next-Action") : Object.keys(h as Record<string, string>).some((k) => k.toLowerCase() === "next-action"));
      if (!isAction) return orig(input, init);
      open++; show("saving");
      // Lock the button that sent this form until the reply comes back (no double saves).
      if (last && Date.now() - last.at < 1500 && !last.b.disabled) { last.b.disabled = true; last.b.setAttribute("aria-busy", "true"); locked.add(last.b); }
      last = null;
      try {
        const r = await orig(input, init);
        // A form that answers with its own error message (e.g. "please write a name") is not "saved".
        const own = r.ok ? answeredWithError(await r.clone().text().catch(() => "")) : false;
        if (--open === 0) { unlock(); if (own) show("idle"); else show(r.ok ? "saved" : "failed", r.ok ? 1600 : 5000); }
        return r;
      } catch (e) {
        if (--open === 0) { unlock(); show("failed", 5000); }
        throw e;
      }
    };
    const onSubmit = (e: SubmitEvent) => {
      const b = e.submitter as HTMLButtonElement | null;
      if (b?.dataset.confirm !== undefined && !window.confirm(b.dataset.confirm || x.sure)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (b && b.tagName === "BUTTON") last = { b, at: Date.now() };
    };
    document.addEventListener("submit", onSubmit, true);
    return () => { window.fetch = orig; document.removeEventListener("submit", onSubmit, true); clearTimeout(hide); };
  }, [x.sure]);
  return (
    <div aria-live="polite" className={`save-pill ${state !== "idle" ? "on" : ""} ${state}`}>
      {state === "saving" && <><i className="save-spin" aria-hidden />{x.saving}</>}
      {state === "saved" && <><span aria-hidden>✓</span>{x.saved}</>}
      {state === "failed" && <>{x.failed}</>}
    </div>
  );
}
