import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/session";
import { projectProfits } from "@/lib/finance";
import { invoiceBalance, invoiceTotals, type Line } from "@/lib/invoice-math";

// CSV for the accountant or Excel. Owner and manager only.
const cell = (v: unknown) => {
  const t = v instanceof Date ? v.toISOString().slice(0, 10) : v == null ? "" : String(v);
  const safe = /^[=+\-@\t\r]/.test(t) ? `'${t}` : t; // stop spreadsheet formula injection
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const csv = (rows: unknown[][]) => "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");

export async function GET(req: Request) {
  const user = await currentUser();
  if (!user || !ADMIN_ROLES.includes(user.role)) return new NextResponse("Not allowed", { status: 403 });
  const type = new URL(req.url).searchParams.get("type") ?? "transactions";
  let rows: unknown[][];
  if (type === "invoices") {
    const list = await db.invoice.findMany({ include: { client: true, project: true, payments: true }, orderBy: { issuedAt: "desc" } });
    rows = [["Number", "Client", "Project", "Issued", "Due", "Terms days", "Status", "Subtotal USD", "Discount USD", "Tax %", "Tax USD", "Total USD", "Paid USD", "Refunded USD", "Credit notes USD", "Balance due USD", "Paid on", "Method", "USD to IQD"], ...list.map((i) => {
      const tot = invoiceTotals(i.items as Line[], i.discountUsd, i.taxPct);
      const b = invoiceBalance(i, i.payments);
      return [i.number, i.client.company, i.project?.code, i.issuedAt, i.dueAt, i.termsDays, i.status, tot.subtotal, i.discountUsd, i.taxPct, tot.tax, i.totalUsd, b.paid, b.refunded, b.credited, b.due, i.paidAt, i.method, i.rateIqd];
    })];
  } else if (type === "payments") {
    const list = await db.payment.findMany({ include: { invoice: { include: { client: true } } }, orderBy: { date: "desc" } });
    rows = [["Number", "Type", "Date", "Invoice", "Client", "Method", "Amount USD", "Note"], ...list.map((p) => [p.number, p.kind, p.date, p.invoice.number, p.invoice.client.company, p.method, p.kind === "PAYMENT" ? p.amountUsd : -p.amountUsd, p.note])];
  } else if (type === "projects") {
    const list = await projectProfits({});
    rows = [["Code", "Project", "Client", "Side", "Status", "Price USD", "Cost USD", "Profit USD", "Margin %", "Hours used", "Hour budget"], ...list.map((p) => [p.code, p.title, p.client, p.side, p.status, p.price, Math.round(p.cost), Math.round(p.profit), p.margin ?? "", p.hoursUsed.toFixed(1), p.budgetHours])];
  } else {
    const list = await db.transaction.findMany({ include: { project: true }, orderBy: { date: "desc" } });
    rows = [["Date", "Type", "Side", "Category", "Amount USD", "Project", "Note"], ...list.map((t) => [t.date, t.type, t.side, t.category, t.type === "EXPENSE" ? -t.amountUsd : t.amountUsd, t.project?.code, t.note])];
  }
  return new NextResponse(csv(rows), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="shoshi-${type}-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
