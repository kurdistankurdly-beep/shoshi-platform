"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLang } from "@/app/actions/auth";

const L = [
  ["en", "EN"],
  ["ku", "کوردی"],
  ["ar", "عربي"],
] as const;

export function LangSwitch({ current, dark = false }: { current: string; dark?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex gap-1" role="group" aria-label="Language">
      {L.map(([k, label]) => (
        <button
          key={k}
          disabled={pending}
          onClick={() => start(async () => { await setLang(k); router.refresh(); })}
          className={`rounded-full border-[1.5px] px-2.5 py-1 text-xs font-bold ${
            current === k ? (dark ? "border-white bg-white text-ink" : "border-ink bg-ink text-white") : dark ? "border-white/40 text-white" : "border-ink bg-white"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
