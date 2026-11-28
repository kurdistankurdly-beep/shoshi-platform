"use client";
import { useState } from "react";

/**
 * Before/after colour grade: the same frame twice, flat "camera log" on one side and the finished grade on the
 * other. Drag (or use the arrow keys on) the handle to compare. The picture is drawn in SVG: a sunset over
 * the mountains and Erbil's citadel, so it is light and sharp.
 */
function Scene() {
  return (
    <svg viewBox="0 0 800 450" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="gs-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b3f73" /><stop offset=".5" stopColor="#e2725b" /><stop offset=".78" stopColor="#f6c25b" /></linearGradient>
        <radialGradient id="gs-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff6d5" /><stop offset=".45" stopColor="#ffd56b" /><stop offset="1" stopColor="#ffd56b" stopOpacity="0" /></radialGradient>
        <linearGradient id="gs-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a4b3a" /><stop offset="1" stopColor="#2a1c1f" /></linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#gs-sky)" />
      <circle cx="560" cy="250" r="130" fill="url(#gs-sun)" />
      <circle cx="560" cy="250" r="44" fill="#fff1c2" />
      <path d="M0 280 L90 210 L170 255 L260 175 L360 250 L440 205 L540 265 L640 190 L730 240 L800 215 V450 H0Z" fill="#8e5a6e" opacity=".75" />
      <path d="M0 315 L120 260 L230 300 L330 250 L450 305 L560 265 L690 300 L800 270 V450 H0Z" fill="#5a3a52" />
      <path d="M150 330 Q170 300 230 296 L520 296 Q590 300 610 330Z" fill="#3a2630" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => <rect key={k} x={236 + k * 24} y={k % 3 === 0 ? 270 : 280} width="16" height={k % 3 === 0 ? 26 : 16} fill="#3a2630" />)}
      <rect x="352" y="246" width="22" height="50" fill="#3a2630" /><path d="M350 246 L363 228 L376 246Z" fill="#3a2630" />
      <rect x="0" y="330" width="800" height="120" fill="url(#gs-ground)" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <rect key={k} x={40 + k * 100} y={352 + (k % 2) * 14} width={60} height={5} rx="2.5" fill="#f6c25b" opacity={0.35 + (k % 3) * 0.15} />)}
      <g fill="#1d1418"><circle cx="118" cy="352" r="9" /><path d="M106 362 h24 l6 48 h-36z" /><rect x="132" y="368" width="34" height="18" rx="4" /><circle cx="170" cy="377" r="7" fill="#2b2b2b" /></g>
    </svg>
  );
}

export function GradeSlider({ raw, graded, label }: { raw: string; graded: string; label: string }) {
  const [x, setX] = useState(50);
  return (
    <div className="grade relative aspect-[16/9] w-full overflow-hidden rounded-[28px] border-4 border-ink bg-ink shadow-[10px_10px_0_var(--color-teal)]" dir="ltr">
      <div className="absolute inset-0" style={{ filter: "saturate(.28) contrast(.7) brightness(1.12)" }}><Scene /></div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${x}%)`, filter: "saturate(1.25) contrast(1.08)" }}><Scene /></div>
      <span className="absolute start-4 top-4 rounded-full bg-black/55 px-3 py-1 text-xs font-black tracking-widest text-white">{raw}</span>
      <span className="absolute end-4 top-4 rounded-full bg-orange px-3 py-1 text-xs font-black tracking-widest text-white">{graded}</span>
      <div className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white shadow-[0_0_12px_rgb(0_0_0/.4)]" style={{ left: `${x}%` }}>
        <span className="grade-knob absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-white bg-ink text-lg font-black text-white">⇆</span>
      </div>
      <input type="range" min={0} max={100} value={x} onChange={(e) => setX(+e.target.value)} aria-label={label} className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
    </div>
  );
}
