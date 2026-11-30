export const usd = (n: number) => (n < 0 ? "−" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("en-US");
/** Dinars for one US dollar (USD_TO_IQD in .env). */
export const iqdRate = () => Number(process.env.USD_TO_IQD ?? process.env.NEXT_PUBLIC_USD_TO_IQD ?? 1310) || 1310;
export const iqd = (n: number, at?: number) => {
  const rate = at || iqdRate();
  return Math.round((n * rate) / 1000).toLocaleString("en-US") + "k IQD";
};
export const pct = (n: number) => `${Math.round(n)}%`;
export const day = (d?: Date | string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—";
export const dayFull = (d?: Date | string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const dateTime = (d?: Date | string | null) =>
  d ? new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
export const hours = (min: number) => `${(min / 60).toFixed(1)} h`;
export const secs = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const bytes = (n: number) =>
  n > 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.ceil(n / 1e3)} KB`;
export const isLate = (d?: Date | null) => !!d && new Date(d).getTime() < Date.now();
