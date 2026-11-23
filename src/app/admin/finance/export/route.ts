import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/session";
import { projectProfits } from "@/lib/finance";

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
    const list = await db.invoice.findMany({ include: { client: true, project: true }, orderBy: { issuedAt: "desc" } });
    rows = [["Number", "Client", "Project", "Issued", "Due", "Status", "Paid on", "Method", "Total USD"], ...list.map((i) => [i.number, i.client.company, i.project?.code, i.issuedAt, i.dueAt, i.status, i.paidAt, i.method, i.totalUsd])];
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
