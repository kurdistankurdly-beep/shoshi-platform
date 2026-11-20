// Brand collage tiles drawn in SVG, used where real portfolio media is not uploaded yet.
const COLORS: Record<string, string> = { teal: "#4BB8D0", orange: "#E8622C", yellow: "#F5C842" };

export function Art({ kind, color = "teal", className = "" }: { kind: string; color?: string; className?: string }) {
  const c = COLORS[color] ?? COLORS.teal;
  const bg: Record<string, [string, string]> = {
    reel: ["#3d4a52", "#11181c"], brand: ["#f2e6d8", "#d9c3a8"], event: ["#2b2b33", "#5a3b4e"], app: ["#e9f2f5", "#bcd8e0"],
    web: ["#fdf3d3", "#f5dfa0"], system: ["#e2f4f8", "#a9d9e6"], hardware: ["#1f2428", "#3a4248"],
  };
  const [a, b] = bg[kind] ?? bg.reel;
  const id = `g-${kind}-${color}`;
  return (
    <svg viewBox="0 0 400 500" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      <rect width="400" height="500" fill={`url(#${id})`} />
      {kind === "reel" && (<g><ellipse cx="200" cy="300" rx="110" ry="60" fill="#d9b38c" /><ellipse cx="200" cy="290" rx="90" ry="40" fill="#6b3f22" />
        <path d="M170 220c-20-40 30-60 5-110M200 220c-20-40 30-60 5-110M230 220c-20-40 30-60 5-110" stroke="rgba(255,255,255,.5)" strokeWidth="6" fill="none" /></g>)}
      {kind === "brand" && (<g><rect x="45" y="140" width="90" height="220" fill="#4BB8D0" /><rect x="155" y="140" width="90" height="220" fill="#E8622C" /><rect x="265" y="140" width="90" height="220" fill="#F5C842" />
        <circle cx="310" cy="190" r="28" fill="#fff" /><rect x="295" y="270" width="30" height="70" fill="#fff" /><rect x="185" y="190" width="30" height="30" fill="#fff" /><rect x="185" y="270" width="30" height="30" fill="#fff" /></g>)}
      {kind === "event" && (<g>{Array.from({ length: 40 }, (_, k) => <circle key={k} cx={(k * 67) % 400} cy={(k * 41) % 260} r={3 + (k % 4)} fill="#F5C842" opacity={(k % 5) / 6 + 0.1} />)}
        <circle cx="170" cy="360" r="50" fill="#111" /><circle cx="240" cy="360" r="50" fill="#111" /></g>)}
      {(kind === "app" || kind === "system") && (<g><rect x="120" y="80" width="160" height="320" rx="22" fill="#1F2428" /><rect x="132" y="100" width="136" height="280" rx="8" fill="#fff" />
        <rect x="144" y="116" width="112" height="40" rx="6" fill={c} />{[0, 1, 2, 3].map((k) => <rect key={k} x="144" y={172 + k * 46} width="112" height="30" rx="6" fill={k % 2 ? "#E8622C" : "#F5C842"} opacity=".85" />)}</g>)}
      {kind === "web" && (<g><rect x="50" y="120" width="300" height="220" rx="12" fill="#1F2428" /><rect x="62" y="146" width="276" height="182" fill="#fff" /><circle cx="68" cy="133" r="4" fill="#E8622C" /><circle cx="80" cy="133" r="4" fill="#F5C842" />
        <rect x="76" y="160" width="140" height="18" fill={c} /><rect x="76" y="188" width="248" height="70" fill="#e7eef1" /><rect x="76" y="268" width="76" height="46" fill="#4BB8D0" /><rect x="162" y="268" width="76" height="46" fill="#E8622C" /><rect x="248" y="268" width="76" height="46" fill="#F5C842" /></g>)}
      {kind === "hardware" && (<g>{[0, 1, 2, 3].map((k) => <rect key={k} x={60 + (k % 2) * 150} y={110 + Math.floor(k / 2) * 150} width="130" height="120" rx="10" fill={["#4BB8D0", "#E8622C", "#F5C842", "#fff"][k]} />)}
        <rect x="190" y="400" width="20" height="60" fill="#fff" /></g>)}
    </svg>
  );
}
