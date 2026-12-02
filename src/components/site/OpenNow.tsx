"use client";
import { useEffect, useState } from "react";

/** Erbil time: open Saturday to Thursday, 9:00 to 18:00. */
const SCRIPT = `(function(){try{var e=document.getElementById('open-now');if(!e)return;var w='',h=0;new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Baghdad',weekday:'short',hour:'numeric',hourCycle:'h23'}).formatToParts(new Date()).forEach(function(x){if(x.type==='weekday')w=x.value;if(x.type==='hour')h=+x.value});e.setAttribute('data-open',w!=='Fri'&&h>=9&&h<18?'1':'0');e.hidden=false}catch(x){}})()`;

function openNow() {
  let w = "", h = 0;
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Baghdad", weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date()).forEach((x) => {
    if (x.type === "weekday") w = x.value;
    if (x.type === "hour") h = +x.value;
  });
  return w !== "Fri" && h >= 9 && h < 18;
}

/**
 * A small live line under the opening hours: "Open now" with a green dot, or "Closed now" and when we
 * reply. Worked out in the visitor's browser (Erbil time), so it is never out of date. The inline script
 * does the same on the static preview copy, which has no React.
 */
export function OpenNow({ open, closed }: { open: string; closed: string }) {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => { setOn(openNow()); const id = setInterval(() => setOn(openNow()), 60_000); return () => clearInterval(id); }, []);
  return (
    <>
      <span id="open-now" className="open-now" hidden={on === null} data-open={on === null ? undefined : on ? "1" : "0"} suppressHydrationWarning>
        <i aria-hidden />
        <span className="on">{open}</span>
        <span className="off">{closed}</span>
      </span>
      <script data-keep dangerouslySetInnerHTML={{ __html: SCRIPT }} />
    </>
  );
}
