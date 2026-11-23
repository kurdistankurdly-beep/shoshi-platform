// Price offers sent to leads. No database here, so it is easy to test.

export type OfferLine = { text: string; qty: number; priceUsd: number };
export const OFFER_ROWS = 6;

/** Reads the offer form's rows (text_0, qty_0, price_0 …). Empty rows are skipped; numbers are kept sane. */
export function readOfferLines(get: (key: string) => string): { items: OfferLine[]; totalUsd: number } {
  const items: OfferLine[] = [];
  for (let i = 0; i < OFFER_ROWS; i++) {
    const text = get(`text_${i}`).trim().slice(0, 200);
    const price = Math.round(Number(get(`price_${i}`)) || 0);
    if (!text || price <= 0) continue;
    const qty = Math.min(999, Math.max(1, Math.round(Number(get(`qty_${i}`)) || 1)));
    items.push({ text, qty, priceUsd: Math.min(1_000_000, price) });
  }
  return { items, totalUsd: items.reduce((a, l) => a + l.qty * l.priceUsd, 0) };
}

export const nextOfferNumber = (existing: string[]) =>
  `P-${existing.reduce((m, s) => Math.max(m, Number(s.replace(/\D/g, "")) || 0), 1000) + 1}`;

export type OfferState = "accepted" | "expired" | "seen" | "sent";
export function offerState(o: { acceptedAt: Date | null; validUntil: Date; viewedAt: Date | null }, now: Date): OfferState {
  if (o.acceptedAt) return "accepted";
  if (o.validUntil.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) return "expired";
  return o.viewedAt ? "seen" : "sent";
}
