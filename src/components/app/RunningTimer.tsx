"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { stopTimer } from "@/app/actions/admin";
import { clock } from "@/lib/timer";
import { Submit } from "./Submit";

/** The bar at the top of the back office while a work timer runs. */
export function RunningTimer({ title, start, label, stop, href }: { title: string; start: string; label: string; stop: string; href: string }) {
  const since = new Date(start).getTime();
  const [now, setNow] = useState(since);
  useEffect(() => {
    setNow(Date.now());
    const i = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(i);
  }, []);
  const min = Math.max(0, Math.floor((now - since) / 60000));
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-ink print:hidden px-4 py-2.5 text-white" role="status" id="running-timer">
      <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-orange" /></span>
      <span className="text-sm text-[#cfd6da]">{label}</span>
      <Link href={href} className="min-w-0 flex-1 truncate font-bold hover:underline">{title}</Link>
      <b className="num text-lg" dir="ltr">{clock(min)}</b>
      <form action={stopTimer}><Submit className="btn-o btn-sm">{stop}</Submit></form>
    </div>
  );
}
