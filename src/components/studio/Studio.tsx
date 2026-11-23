"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { STUDIO_EN, type StudioText } from "./studio-text";

/* Shoshi Studio: in-browser photo and video editor.
   Photo: adjust, filters, crop for social, rotate/flip, text layers you drag, stickers, logo, undo/redo, export.
   Video: trim, speed, the same look and text, export by recording the canvas (WebM/MP4, depends on browser). */

type Adjust = { brightness: number; contrast: number; saturation: number; warmth: number; blur: number; vignette: number; hue: number };
type Layer = { id: number; text: string; x: number; y: number; size: number; color: string; weight: number; bg: boolean };
type Sticker = { id: number; kind: "circle" | "star" | "badge"; x: number; y: number; size: number; color: string };
type Frame = "none" | "rails" | "border";
type State = { adj: Adjust; filter: string; ratio: string; rotate: number; flip: boolean; layers: Layer[]; stickers: Sticker[]; logo: boolean; frame: Frame; frameColor: string };

const DEFAULT_ADJ: Adjust = { brightness: 100, contrast: 100, saturation: 100, warmth: 0, blur: 0, vignette: 0, hue: 0 };
const FILTERS: Record<string, string> = {
  none: "",
  erbil: "sepia(.25) saturate(1.3) contrast(1.05)",
  mono: "grayscale(1) contrast(1.15)",
  vivid: "saturate(1.6) contrast(1.1)",
  film: "sepia(.35) contrast(.9) brightness(1.05)",
  cool: "hue-rotate(-12deg) saturate(1.1)",
  noir: "grayscale(1) contrast(1.5) brightness(.9)",
  sunset: "sepia(.4) saturate(1.5) hue-rotate(-15deg)",
  fade: "contrast(.8) brightness(1.1) saturate(.8)",
};
const RATIOS: [string, keyof StudioText][] = [["orig", "original"], ["1:1", "post"], ["4:5", "feed"], ["9:16", "story"], ["16:9", "youtube"]];
const PALETTE = ["#ffffff", "#1f2428", "#4bb8d0", "#e8622c", "#f5c842"];

function initial(): State {
  return { adj: { ...DEFAULT_ADJ }, filter: "none", ratio: "orig", rotate: 0, flip: false, layers: [], stickers: [], logo: false, frame: "none", frameColor: "#ffffff" };
}

/** Ready designs: size, look, words and stickers in one tap. `a` is the main colour (the client's brand colour when they have one). */
function template(key: string, t: StudioText, a: string): State {
  let n = Date.now();
  const L = (text: string, x: number, y: number, size: number, color: string, weight = 900, bg = false): Layer => ({ id: n++, text, x, y, size, color, weight, bg });
  const base = initial();
  switch (key) {
    case "sale":
      return { ...base, ratio: "9:16", filter: "vivid", adj: { ...DEFAULT_ADJ, vignette: 35 }, frame: "rails", frameColor: a,
        layers: [L(t.wSale, 0.5, 0.2, 0.2, "#ffffff"), L(t.wSaleSub, 0.5, 0.31, 0.06, "#1f2428", 800, true)], stickers: [{ id: n++, kind: "star", x: 0.82, y: 0.1, size: 0.07, color: "#f5c842" }] };
    case "new":
      return { ...base, ratio: "1:1", adj: { ...DEFAULT_ADJ, brightness: 106, contrast: 110, saturation: 112 }, frame: "border", frameColor: "#ffffff",
        layers: [L(t.wNew, 0.5, 0.78, 0.07, "#ffffff"), L(t.wNewSub, 0.5, 0.88, 0.045, a, 800, true)], stickers: [{ id: n++, kind: "badge", x: 0.16, y: 0.1, size: 0.05, color: a }] };
    case "quote":
      return { ...base, ratio: "4:5", filter: "fade", adj: { ...DEFAULT_ADJ, brightness: 62, vignette: 45, blur: 2 },
        layers: [L(t.wQuote, 0.5, 0.45, 0.055, "#ffffff", 800), L(t.wQuoteBy, 0.5, 0.58, 0.035, a, 700)] };
    case "event":
      return { ...base, ratio: "16:9", filter: "film", adj: { ...DEFAULT_ADJ, vignette: 50 }, logo: true,
        layers: [L(t.wEvent, 0.5, 0.42, 0.08, "#ffffff"), L(t.wEventSub, 0.5, 0.6, 0.035, "#1f2428", 800, true)] };
    case "menu":
      return { ...base, ratio: "4:5", filter: "erbil", adj: { ...DEFAULT_ADJ, warmth: 14, vignette: 25 }, frame: "rails", frameColor: a,
        layers: [L(t.wMenu, 0.5, 0.8, 0.075, "#ffffff"), L(t.wMenuPrice, 0.5, 0.9, 0.05, "#1f2428", 900, true)] };
    default:
      return base;
  }
}
const TEMPLATES: [string, keyof StudioText, string][] = [["sale", "tplSale", "9:16"], ["new", "tplNew", "1:1"], ["quote", "tplQuote", "4:5"], ["event", "tplEvent", "16:9"], ["menu", "tplMenu", "4:5"]];

export function Studio({ brandColors = [], save, t = STUDIO_EN }: { brandColors?: string[]; save?: (f: FormData) => Promise<string>; t?: StudioText }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [mode, setMode] = useState<"photo" | "video">("photo");
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [vidReady, setVidReady] = useState(false);
  const [tool, setTool] = useState("templates");
  const [st, setSt] = useState<State>(initial);
  const [hist, setHist] = useState<State[]>([]);
  const [future, setFuture] = useState<State[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [compare, setCompare] = useState(false);
  const [trim, setTrim] = useState<[number, number]>([0, 100]);
  const [speed, setSpeed] = useState(1);
  const [duration, setDuration] = useState(0);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const logo = useRef<HTMLImageElement | null>(null);
  const drag = useRef<{ id: number; kind: "layer" | "sticker"; dx: number; dy: number } | null>(null);
  const colors = [...new Set([...PALETTE, ...brandColors])];

  // Load logo once and a sample photo so the editor opens ready to use.
  useEffect(() => {
    const l = new Image(); l.src = "/logo-white.png"; l.onload = () => (logo.current = l);
    const c = document.createElement("canvas"); c.width = 1200; c.height = 900; const x = c.getContext("2d")!;
    const g = x.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, "#7cc6dd"); g.addColorStop(0.55, "#f3d6a4"); g.addColorStop(1, "#c46a3b");
    x.fillStyle = g; x.fillRect(0, 0, 1200, 900);
    x.fillStyle = "#f7e7b0"; x.beginPath(); x.arc(860, 300, 90, 0, 7); x.fill();
    x.fillStyle = "#5b3a2b"; x.beginPath(); x.moveTo(0, 700); x.lineTo(250, 460); x.lineTo(470, 640); x.lineTo(700, 420); x.lineTo(1000, 660); x.lineTo(1200, 520); x.lineTo(1200, 900); x.lineTo(0, 900); x.fill();
    x.fillStyle = "#2f2018"; x.fillRect(0, 780, 1200, 120);
    const im = new Image(); im.onload = () => setImg(im); im.src = c.toDataURL();
  }, []);

  const commit = (next: State | ((s: State) => State)) => {
    const n = typeof next === "function" ? next(st) : next;
    setHist((h) => [...h.slice(-40), st]);
    setFuture([]);
    setSt(n);
  };
  // Slider moves update live; history is saved when the slider is first pressed.
  const live = (fn: (s: State) => State) => setSt(fn);
  const undo = () => {
    if (!hist.length) return;
    setFuture((f) => [st, ...f]);
    setSt(hist[hist.length - 1]);
    setHist((h) => h.slice(0, -1));
  };
  const redo = () => {
    if (!future.length) return;
    setHist((h) => [...h, st]);
    setSt(future[0]);
    setFuture((f) => f.slice(1));
  };

  const sourceSize = () => {
    if (mode === "video" && video.current && vidReady) return [video.current.videoWidth, video.current.videoHeight];
    if (img) return [img.naturalWidth, img.naturalHeight];
    return [0, 0];
  };

  const render = useCallback(() => {
    const cv = canvas.current; if (!cv) return;
    const src: CanvasImageSource | null = mode === "video" ? (vidReady ? video.current : null) : img;
    if (!src) return;
    let [w, h] = sourceSize(); if (!w) return;
    const rot = st.rotate % 180 !== 0;
    if (rot) [w, h] = [h, w];
    // Crop to the chosen ratio from the centre.
    let cw = w, ch = h;
    if (st.ratio !== "orig") { const [a, b] = st.ratio.split(":").map(Number); const r = a / b; cw = w; ch = w / r; if (ch > h) { ch = h; cw = h * r; } }
    const scale = Math.min(1, 1600 / Math.max(cw, ch));
    cv.width = Math.round(cw * scale); cv.height = Math.round(ch * scale);
    const g = cv.getContext("2d")!;
    g.save();
    const a = st.adj;
    g.filter = compare ? "none" : `brightness(${a.brightness}%) contrast(${a.contrast}%) saturate(${a.saturation}%) hue-rotate(${a.hue}deg) blur(${a.blur * scale}px) ${FILTERS[st.filter]}`;
    g.translate(cv.width / 2, cv.height / 2);
    g.rotate((st.rotate * Math.PI) / 180);
    if (st.flip) g.scale(-1, 1);
    const [sw, sh] = sourceSize();
    const dw = sw * scale, dh = sh * scale;
    g.drawImage(src, -dw / 2, -dh / 2, dw, dh);
    g.restore();
    if (compare) return;
    if (a.warmth) { g.globalCompositeOperation = "overlay"; g.fillStyle = a.warmth > 0 ? `rgba(255,140,40,${a.warmth / 200})` : `rgba(40,140,255,${-a.warmth / 200})`; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = "source-over"; }
    if (a.vignette) { const r = g.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * 0.3, cv.width / 2, cv.height / 2, Math.max(cv.width, cv.height) * 0.75); r.addColorStop(0, "rgba(0,0,0,0)"); r.addColorStop(1, `rgba(0,0,0,${a.vignette / 100})`); g.fillStyle = r; g.fillRect(0, 0, cv.width, cv.height); }
    for (const s of st.stickers) {
      const x = s.x * cv.width, y = s.y * cv.height, r = s.size * cv.width;
      g.fillStyle = s.color;
      if (s.kind === "circle") { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      if (s.kind === "star") { g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const t = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); } g.closePath(); g.fill(); }
      if (s.kind === "badge") { g.beginPath(); g.roundRect(x - r * 1.6, y - r * 0.6, r * 3.2, r * 1.2, r * 0.6); g.fill(); g.fillStyle = s.color === "#ffffff" ? "#1f2428" : "#fff"; g.font = `800 ${r * 0.6}px Montserrat, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("NEW", x, y); }
      if (sel === -s.id) { g.strokeStyle = "#4bb8d0"; g.lineWidth = 3; g.setLineDash([8, 6]); g.strokeRect(x - r * 1.7, y - r * 1.1, r * 3.4, r * 2.2); g.setLineDash([]); }
    }
    for (const l of st.layers) {
      const fs = l.size * cv.width;
      g.font = `${l.weight} ${fs}px Montserrat, "Noto Sans Arabic", sans-serif`;
      g.textAlign = "center"; g.textBaseline = "middle";
      const x = l.x * cv.width, y = l.y * cv.height, tw = g.measureText(l.text).width;
      if (l.bg) { g.fillStyle = l.color === "#ffffff" ? "#1f2428" : "#ffffff"; g.beginPath(); g.roundRect(x - tw / 2 - fs * 0.4, y - fs * 0.7, tw + fs * 0.8, fs * 1.4, fs * 0.3); g.fill(); }
      else { g.lineWidth = fs / 8; g.strokeStyle = "rgba(0,0,0,.35)"; g.strokeText(l.text, x, y); }
      g.fillStyle = l.color; g.fillText(l.text, x, y);
      if (sel === l.id) { g.strokeStyle = "#4bb8d0"; g.lineWidth = 3; g.setLineDash([8, 6]); g.strokeRect(x - tw / 2 - fs * 0.5, y - fs * 0.8, tw + fs, fs * 1.6); g.setLineDash([]); }
    }
    if (st.frame === "rails") { const w = cv.width * 0.025; g.fillStyle = "#4bb8d0"; g.fillRect(0, 0, w, cv.height); g.fillStyle = st.frameColor; g.fillRect(cv.width - w, 0, w, cv.height); }
    if (st.frame === "border") { const w = cv.width * 0.03; g.strokeStyle = st.frameColor; g.lineWidth = w; g.strokeRect(w / 2, w / 2, cv.width - w, cv.height - w); }
    if (st.logo && logo.current) { const lw = cv.width / 9; g.globalAlpha = 0.9; g.drawImage(logo.current, cv.width - lw - cv.width * 0.03, cv.width * 0.03, lw, (lw * logo.current.naturalHeight) / logo.current.naturalWidth); g.globalAlpha = 1; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, img, vidReady, st, compare, sel]);

  useEffect(() => { render(); }, [render]);

  // Video playback loop inside the trim range.
  useEffect(() => {
    if (mode !== "video") return;
    let raf = 0;
    const loop = () => {
      const v = video.current;
      if (v && vidReady && duration) {
        const a = (trim[0] / 100) * duration, b = (trim[1] / 100) * duration;
        if (v.currentTime < a || v.currentTime > b) v.currentTime = a;
        render();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [mode, vidReady, duration, trim, render]);

  useEffect(() => { if (video.current) video.current.playbackRate = speed; }, [speed]);

  const onFile = (f?: File) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    if (f.type.startsWith("video")) {
      setMode("video"); setVidReady(false);
      const v = video.current!; v.src = url; v.muted = true;
      v.onloadeddata = () => { setDuration(v.duration); setVidReady(true); setTrim([0, 100]); v.play().catch(() => {}); };
    } else {
      setMode("photo");
      const im = new Image(); im.onload = () => { setImg(im); setSt(initial()); setHist([]); setFuture([]); }; im.src = url;
    }
    setMsg("");
  };

  // Hit-test text and stickers so they can be dragged.
  const pos = (e: React.PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const onDown = (e: React.PointerEvent) => {
    const [px, py] = pos(e); const cv = canvas.current!; const g = cv.getContext("2d")!;
    for (const l of [...st.layers].reverse()) {
      g.font = `${l.weight} ${l.size * cv.width}px Montserrat`;
      const tw = g.measureText(l.text).width / cv.width, th = (l.size * 1.6 * cv.width) / cv.height;
      if (Math.abs(px - l.x) < tw / 2 + l.size / 2 && Math.abs(py - l.y) < th / 2) { setSel(l.id); setTool("text"); drag.current = { id: l.id, kind: "layer", dx: px - l.x, dy: py - l.y }; cv.setPointerCapture(e.pointerId); setHist((h) => [...h, st]); return; }
    }
    for (const s of [...st.stickers].reverse()) {
      if (Math.abs(px - s.x) < s.size * 1.6 && Math.abs(py - s.y) < (s.size * 1.1 * cv.width) / cv.height) { setSel(-s.id); setTool("stickers"); drag.current = { id: s.id, kind: "sticker", dx: px - s.x, dy: py - s.y }; cv.setPointerCapture(e.pointerId); setHist((h) => [...h, st]); return; }
    }
    setSel(null);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const [px, py] = pos(e);
    const x = Math.max(0, Math.min(1, px - d.dx)), y = Math.max(0, Math.min(1, py - d.dy));
    if (d.kind === "layer") live((s) => ({ ...s, layers: s.layers.map((l) => (l.id === d.id ? { ...l, x, y } : l)) }));
    else live((s) => ({ ...s, stickers: s.stickers.map((k) => (k.id === d.id ? { ...k, x, y } : k)) }));
  };
  const onUp = () => { drag.current = null; };

  const selLayer = st.layers.find((l) => l.id === sel);
  const updLayer = (p: Partial<Layer>, keep = false) => (keep ? live : commit)((s) => ({ ...s, layers: s.layers.map((l) => (l.id === sel ? { ...l, ...p } : l)) }));

  const exportPhoto = async (asJpeg: boolean) => {
    setSel(null); await new Promise((r) => setTimeout(r, 30)); render();
    const type = asJpeg ? "image/jpeg" : "image/png";
    const blob: Blob = await new Promise((r) => canvas.current!.toBlob((b) => r(b!), type, 0.92));
    return new File([blob], `shoshi-studio-${Date.now()}.${asJpeg ? "jpg" : "png"}`, { type });
  };

  const exportVideo = async () => {
    const v = video.current!, cv = canvas.current!;
    const types = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm"];
    const mime = types.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t));
    if (!mime) throw new Error(t.noVideo);
    setSel(null);
    const stream = cv.captureStream(30);
    try {
      v.muted = false;
      const vs = (v as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream?.();
      vs?.getAudioTracks().forEach((t) => stream.addTrack(t));
    } catch { /* no audio */ }
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    const a = (trim[0] / 100) * duration, b = (trim[1] / 100) * duration;
    v.currentTime = a; await v.play();
    rec.start(250);
    await new Promise<void>((res) => { const chk = () => (v.currentTime >= b - 0.05 || v.ended ? res() : requestAnimationFrame(chk)); chk(); });
    rec.stop(); v.muted = true;
    await new Promise((r) => (rec.onstop = r));
    const ext = mime.startsWith("video/mp4") ? "mp4" : "webm";
    return new File(chunks, `shoshi-studio-${Date.now()}.${ext}`, { type: mime.split(";")[0] });
  };

  const doExport = async (target: "download" | "save", jpeg = true) => {
    setBusy(true); setMsg(mode === "video" ? t.exportingVideo : t.exporting);
    try {
      const f = mode === "video" ? await exportVideo() : await exportPhoto(jpeg);
      if (target === "download") {
        const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
        setMsg(t.downloaded);
      } else if (save) {
        const fd = new FormData(); fd.append("file", f); await save(fd);
        setMsg(t.saved);
      }
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };

  const slider = (key: keyof Adjust, label: string, min: number, max: number) => (
    <label className="block">
      <span className="flex justify-between text-xs font-semibold text-[#cfd6da]">{label}<span className="num">{st.adj[key]}</span></span>
      <input type="range" min={min} max={max} value={st.adj[key]} className="w-full accent-teal"
        onPointerDown={() => setHist((h) => [...h, st])}
        onChange={(e) => live((s) => ({ ...s, adj: { ...s.adj, [key]: +e.target.value } }))} />
    </label>
  );
  const darkBtn = (on: boolean) => `rounded-lg border px-2 py-1.5 text-xs font-semibold ${on ? "border-teal bg-teal text-white" : "border-[#3a4248] bg-ink-3 text-white"}`;

  return (
    <div className="grid overflow-hidden rounded-2xl bg-[#15191c] text-[#e6eaec] lg:grid-cols-[200px_1fr_270px]">
      <div className="flex flex-wrap gap-1 bg-[#1d2226] p-3 lg:flex-col lg:flex-nowrap">
        <span className="hidden px-2 pt-1 text-[11px] uppercase tracking-wider text-[#7d8a92] lg:block">{t.tools}</span>
        {[["templates", t.templates], ["adjust", t.adjust], ["filters", t.filters], ["crop", t.crop], ["text", t.text], ["stickers", t.stickers], ...(mode === "video" ? [["video", t.trim]] : [])].map(([k, l]) => (
          <button key={k} onClick={() => setTool(k)} className={`rounded-xl px-3 py-2 text-start text-sm font-semibold ${tool === k ? "bg-ink-3 text-white" : "text-[#cfd6da] hover:bg-ink-3"}`}>{l}</button>
        ))}
        <div className="mt-auto hidden gap-1 p-1 lg:flex">
          <button onClick={undo} disabled={!hist.length} className="flex-1 rounded-lg bg-ink-3 py-1.5 text-xs font-bold disabled:opacity-40">{t.undo}</button>
          <button onClick={redo} disabled={!future.length} className="flex-1 rounded-lg bg-ink-3 py-1.5 text-xs font-bold disabled:opacity-40">{t.redo}</button>
        </div>
      </div>

      <div className="flex min-w-0 flex-col items-center justify-center gap-3 p-4" style={{ backgroundImage: "linear-gradient(45deg,#1b1f22 25%,transparent 25%),linear-gradient(-45deg,#1b1f22 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#1b1f22 75%),linear-gradient(-45deg,transparent 75%,#1b1f22 75%)", backgroundSize: "20px 20px" }}>
        <canvas ref={canvas} className="max-h-[60vh] max-w-full touch-none rounded-md shadow-2xl" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} aria-label={t.canvas} />
        <video ref={video} playsInline muted loop className="hidden" crossOrigin="anonymous" />
        <div className="flex flex-wrap justify-center gap-2">
          <label className="btn-o btn-sm">{t.open}<input type="file" accept="image/*,video/*" hidden onChange={(e) => onFile(e.target.files?.[0])} /></label>
          <button className="btn btn-sm border border-[#3a4248] bg-ink-3 text-white" onPointerDown={() => setCompare(true)} onPointerUp={() => setCompare(false)} onPointerLeave={() => setCompare(false)}>{t.compare}</button>
          <button className="btn btn-sm border border-[#3a4248] bg-ink-3 text-white" onClick={() => { commit(initial()); setSel(null); }}>{t.reset}</button>
          <button className="btn btn-sm border border-[#3a4248] bg-ink-3 text-white lg:hidden" onClick={undo}>{t.undo}</button>
          <button className="btn-t btn-sm" disabled={busy} onClick={() => doExport("download")}>{t.download}</button>
          {save && <button className="btn btn-sm bg-yellow text-ink" disabled={busy} onClick={() => doExport("save")}>{t.saveFiles}</button>}
        </div>
        {msg && <p className="text-xs text-[#9aa6ad]">{msg}</p>}
      </div>

      <div className="flex flex-col gap-3 bg-[#1d2226] p-4 text-sm">
        {tool === "templates" && (<>
          <p className="text-xs text-[#9aa6ad]">{t.tplHint}</p>
          <div className="grid grid-cols-2 gap-1.5">
            {TEMPLATES.map(([k, l, r]) => (
              <button key={k} className={`${darkBtn(false)} flex flex-col items-start gap-0.5 py-2 text-start`} onClick={() => { const n = template(k, t, brandColors[0] ?? "#e8622c"); commit(n); setSel(n.layers[0]?.id ?? null); setTool("text"); }}>
                <span>{t[l]}</span><span className="num text-[10px] font-normal text-[#9aa6ad]">{r}</span>
              </button>
            ))}
          </div>
          <span className="text-xs font-semibold text-[#cfd6da]">{t.frame}</span>
          <div className="grid grid-cols-3 gap-1.5">
            {([["none", t.frameNone], ["rails", t.frameRails], ["border", t.frameBorder]] as [Frame, string][]).map(([f, l]) => <button key={f} className={darkBtn(st.frame === f)} onClick={() => commit((s) => ({ ...s, frame: f }))}>{l}</button>)}
          </div>
          {st.frame !== "none" && <div className="flex flex-wrap gap-1.5">{colors.map((c) => <button key={c} aria-label={`${t.colour} ${c}`} onClick={() => commit((s) => ({ ...s, frameColor: c }))} className={`h-7 w-7 rounded-md border-2 ${st.frameColor === c ? "border-teal" : "border-[#3a4248]"}`} style={{ background: c }} />)}</div>}
        </>)}
        {tool === "adjust" && (<>
          {slider("brightness", t.brightness, 40, 160)}
          {slider("contrast", t.contrast, 40, 160)}
          {slider("saturation", t.saturation, 0, 200)}
          {slider("warmth", t.warmth, -40, 40)}
          {slider("hue", t.hue, -60, 60)}
          {slider("vignette", t.vignette, 0, 80)}
          {slider("blur", t.blur, 0, 10)}
          <button className="btn btn-sm border border-[#3a4248] bg-ink-3 text-white" onClick={() => commit((s) => ({ ...s, adj: { brightness: 106, contrast: 112, saturation: 118, warmth: 6, blur: 0, vignette: 18, hue: 0 } }))}>{t.auto}</button>
        </>)}
        {tool === "filters" && (
          <div className="grid grid-cols-3 gap-1.5">
            {Object.keys(FILTERS).map((f) => <button key={f} onClick={() => commit((s) => ({ ...s, filter: f }))} className={`${darkBtn(st.filter === f)} capitalize`}>{f === "none" ? t.original : f}</button>)}
          </div>
        )}
        {tool === "crop" && (<>
          <p className="text-xs text-[#9aa6ad]">{t.pickSize}</p>
          <div className="grid grid-cols-2 gap-1.5">{RATIOS.map(([k, l]) => <button key={k} onClick={() => commit((s) => ({ ...s, ratio: k }))} className={darkBtn(st.ratio === k)}>{t[l]}</button>)}</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button className={darkBtn(false)} onClick={() => commit((s) => ({ ...s, rotate: (s.rotate + 90) % 360 }))}>{t.rotate}</button>
            <button className={darkBtn(st.flip)} onClick={() => commit((s) => ({ ...s, flip: !s.flip }))}>{t.flip}</button>
          </div>
        </>)}
        {tool === "text" && (<>
          <button className="btn-o btn-sm" onClick={() => { const id = Date.now(); commit((s) => ({ ...s, layers: [...s.layers, { id, text: t.yourText, x: 0.5, y: 0.82, size: 0.07, color: "#ffffff", weight: 900, bg: false }] })); setSel(id); }}>{t.addText}</button>
          {selLayer ? (<>
            <label className="text-xs font-semibold text-[#cfd6da]" htmlFor="ltext">{t.textLabel}</label>
            <input id="ltext" className="input border-[#3a4248] bg-[#15191c] text-white" value={selLayer.text} onFocus={() => setHist((h) => [...h, st])} onChange={(e) => updLayer({ text: e.target.value }, true)} />
            <label className="text-xs font-semibold text-[#cfd6da]">{t.size}
              <input type="range" min={2} max={20} value={Math.round(selLayer.size * 100)} onPointerDown={() => setHist((h) => [...h, st])} onChange={(e) => updLayer({ size: +e.target.value / 100 }, true)} className="w-full accent-teal" />
            </label>
            <div className="flex flex-wrap gap-1.5">{colors.map((c) => <button key={c} aria-label={`${t.colour} ${c}`} onClick={() => updLayer({ color: c })} className={`h-7 w-7 rounded-md border-2 ${selLayer.color === c ? "border-teal" : "border-[#3a4248]"}`} style={{ background: c }} />)}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {[[500, t.regular], [700, t.bold], [900, t.heavy]].map(([w, l]) => <button key={w} className={darkBtn(selLayer.weight === w)} onClick={() => updLayer({ weight: w as number })}>{l}</button>)}
            </div>
            <button className={darkBtn(selLayer.bg)} onClick={() => updLayer({ bg: !selLayer.bg })}>{t.labelBg}</button>
            <button className="text-xs font-bold text-bad" onClick={() => { commit((s) => ({ ...s, layers: s.layers.filter((l) => l.id !== sel) })); setSel(null); }}>{t.deleteText}</button>
          </>) : <p className="text-xs text-[#9aa6ad]">{t.textHint}</p>}
        </>)}
        {tool === "stickers" && (<>
          <div className="grid grid-cols-3 gap-1.5">
            {(["circle", "star", "badge"] as const).map((k) => (
              <button key={k} className={`${darkBtn(false)} capitalize`} onClick={() => { const id = Date.now(); commit((s) => ({ ...s, stickers: [...s.stickers, { id, kind: k, x: 0.5, y: 0.4, size: 0.06, color: "#f5c842" }] })); setSel(-id); }}>{t[k]}</button>
            ))}
          </div>
          {sel !== null && sel < 0 && (<>
            <div className="flex flex-wrap gap-1.5">{colors.map((c) => <button key={c} aria-label={`Colour ${c}`} onClick={() => commit((s) => ({ ...s, stickers: s.stickers.map((k) => (k.id === -sel ? { ...k, color: c } : k)) }))} className="h-7 w-7 rounded-md border-2 border-[#3a4248]" style={{ background: c }} />)}</div>
            <label className="text-xs font-semibold text-[#cfd6da]">{t.size}
              <input type="range" min={2} max={20} defaultValue={6} onPointerDown={() => setHist((h) => [...h, st])} onChange={(e) => live((s) => ({ ...s, stickers: s.stickers.map((k) => (k.id === -sel ? { ...k, size: +e.target.value / 100 } : k)) }))} className="w-full accent-teal" />
            </label>
            <button className="text-start text-xs font-bold text-bad" onClick={() => { commit((s) => ({ ...s, stickers: s.stickers.filter((k) => k.id !== -sel) })); setSel(null); }}>{t.deleteSticker}</button>
          </>)}
          <label className="flex items-center justify-between text-xs font-semibold text-[#cfd6da]">{t.logo}
            <input type="checkbox" checked={st.logo} onChange={(e) => commit((s) => ({ ...s, logo: e.target.checked }))} className="accent-teal" />
          </label>
        </>)}
        {tool === "video" && mode === "video" && (<>
          <p className="text-xs text-[#9aa6ad]">{t.clip.replace("{a}", (duration * trim[0] / 100).toFixed(1)).replace("{b}", (duration * trim[1] / 100).toFixed(1)).replace("{d}", duration.toFixed(1))}</p>
          <label className="text-xs font-semibold text-[#cfd6da]">{t.start}<input dir="ltr" type="range" min={0} max={100} value={trim[0]} onChange={(e) => setTrim([Math.min(+e.target.value, trim[1] - 2), trim[1]])} className="w-full accent-yellow" /></label>
          <label className="text-xs font-semibold text-[#cfd6da]">{t.end}<input dir="ltr" type="range" min={0} max={100} value={trim[1]} onChange={(e) => setTrim([trim[0], Math.max(+e.target.value, trim[0] + 2)])} className="w-full accent-yellow" /></label>
          <div dir="ltr" className="relative h-8 rounded-md bg-[repeating-linear-gradient(90deg,#3a4a52_0_38px,#2f3c43_38px_40px)]">
            <div className="absolute inset-y-0 rounded-md border-2 border-yellow bg-yellow/10" style={{ left: `${trim[0]}%`, right: `${100 - trim[1]}%` }} />
          </div>
          <div className="grid grid-cols-4 gap-1.5">{[0.5, 1, 1.5, 2].map((s) => <button key={s} className={darkBtn(speed === s)} onClick={() => setSpeed(s)}>{s}x</button>)}</div>
          <p className="text-xs text-[#9aa6ad]">{t.burned}</p>
        </>)}
        <p className="mt-auto text-[11px] text-[#7d8a92]">{t.tip}</p>
      </div>
    </div>
  );
}
