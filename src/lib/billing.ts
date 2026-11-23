/** How much of a project's price is billed and paid, and what is left to bill. */
export function billingState(price: number, invoices: { totalUsd: number; status: string }[]) {
  const live = invoices.filter((i) => i.status !== "CANCELLED" && i.status !== "DRAFT");
  const invoiced = live.reduce((a, i) => a + i.totalUsd, 0);
  const paid = live.filter((i) => i.status === "PAID").reduce((a, i) => a + i.totalUsd, 0);
  const left = Math.max(0, price - invoiced);
  // Half up front is the usual deal; offered only before anything is billed.
  const deposit = invoiced === 0 && price > 0 ? Math.round(price / 2) : 0;
  return { invoiced, paid, left, deposit };
}
