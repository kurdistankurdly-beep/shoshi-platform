import "server-only";
import { db } from "./db";
import { k } from "./admin-dict";
import { msg, notify } from "./notify";
import { usd } from "./format";
import { dayKey } from "./shoots";
import { lateReminderDue } from "./daily-rules";
import { periodKey, recurringDue } from "./recurring";
import { serviceDueToday } from "./gear-service";

/**
 * The morning run: marks late invoices, reminds clients and staff, and sends the owner a short brief.
 * Runs once a day (after DAILY_HOUR, 8 by default, in the server's time zone). A row in JobRun makes sure
 * it never runs twice for the same day, even after a restart or with two servers.
 */
export async function runDaily(now = new Date()) {
  const key = `daily:${dayKey(now)}`;
  try {
    await db.jobRun.create({ data: { key } });
  } catch {
    return { ran: false as const, key };
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today.getTime() + 864e5);
  const dayAfter = new Date(today.getTime() + 2 * 864e5);
  let sent = 0;
  const send = async (...a: Parameters<typeof notify>) => { await notify(...a); sent += a[0].filter(Boolean).length; };

  // 1. Invoices past their due date become "late". Clients get a polite reminder on day 1, 7, 14 and 30.
  const nowLate = await db.invoice.findMany({ where: { status: "SENT", dueAt: { lt: today } }, select: { id: true } });
  if (nowLate.length) await db.invoice.updateMany({ where: { id: { in: nowLate.map((i) => i.id) } }, data: { status: "OVERDUE" } });
  const late = await db.invoice.findMany({ where: { status: "OVERDUE" }, include: { client: true } });
  for (const i of late) {
    if (i.method || !lateReminderDue(i.dueAt, today)) continue; // method set = the client said they paid
    await send([i.client.userId], msg(k("Reminder: invoice {number} for {amount} is waiting"), { number: i.number, amount: usd(i.totalUsd) }), "/portal/invoices", msg(k("It was due on {d}. If you already paid, please tell us so we can update it.")
      , { d: new Date(i.dueAt.getFullYear(), i.dueAt.getMonth(), i.dueAt.getDate()) }));
  }

  // 2. Shoots tomorrow: the videographer and the client both get a reminder.
  const shoots = await db.task.findMany({ where: { status: { not: "DONE" }, dueAt: { gte: tomorrow, lt: dayAfter }, OR: [{ role: "VIDEOGRAPHER" }, { location: { not: null } }] } });
  for (const s of shoots) await send([s.assigneeId], msg(k("Tomorrow {d}: {title}"), { d: s.dueAt!, title: s.title }), "/admin/calendar", s.location ?? undefined);
  const clientShoots = await db.shootRequest.findMany({ where: { status: "CONFIRMED", start: { gte: tomorrow, lt: dayAfter } }, include: { client: true } });
  for (const r of clientShoots) await send([r.client.userId], msg(k("Your shoot is tomorrow, {d}"), { d: r.start }), "/portal/shoots#prep", msg(k("{place} · open the list to get ready"), { place: r.location }));

  // 3. Each team member: tasks due today.
  const due = await db.task.groupBy({ by: ["assigneeId"], where: { status: { not: "DONE" }, dueAt: { gte: today, lt: tomorrow }, assigneeId: { not: null } }, _count: true });
  for (const d of due) await send([d.assigneeId], d._count === 1 ? msg(k("Good morning. 1 task is due today.")) : msg(k("Good morning. {n} tasks are due today."), { n: d._count }), "/admin/tasks");

  // 4. Gear that should be back.
  const gear = await db.equipment.findMany({ where: { status: "CHECKED_OUT", returnBy: { lt: today } }, select: { name: true, holderId: true } });
  for (const g of gear) await send([g.holderId], msg(k("Please bring back {name}"), { name: g.name }), "/admin/equipment");

  // 4b. Gear that is due for its regular check today (owner and managers).
  const care = (await db.equipment.findMany({ where: { serviceEveryDays: { not: null } }, select: { id: true, name: true, serviceEveryDays: true, lastService: true } })).filter((e) => serviceDueToday(e, today));
  if (care.length) {
    const ids = (await db.user.findMany({ where: { active: true, role: { in: ["OWNER", "MANAGER"] } }, select: { id: true } })).map((b) => b.id);
    for (const e of care) await send(ids, msg(k("Time to check and clean {name}"), { name: e.name }), `/admin/equipment/${e.id}#service`);
  }

  // 5. Sales: leads to call or message today (to the lead's owner, or the owner and managers).
  const leads = await db.lead.findMany({ where: { stage: { notIn: ["WON", "LOST"] }, nextAt: { lt: tomorrow } }, select: { name: true, ownerId: true } });
  const bossIds = (await db.user.findMany({ where: { active: true, role: { in: ["OWNER", "MANAGER"] } }, select: { id: true } })).map((b) => b.id);
  const perPerson = new Map<string, string[]>();
  for (const l of leads) for (const id of l.ownerId ? [l.ownerId] : bossIds) perPerson.set(id, [...(perPerson.get(id) ?? []), l.name]);
  for (const [id, names] of perPerson) {
    await send([id], names.length === 1 ? msg(k("Follow up today: {name}"), { name: names[0] }) : msg(k("{n} leads to follow up today"), { n: names.length }), "/admin/strategy#pipeline", names.length > 1 ? names.slice(0, 6).join(", ") : undefined);
  }

  // 6. On the 1st: each client with work last month gets their monthly recap.
  if (today.getDate() === 1) {
    const from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const period = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, "0")}`;
    const active = await db.client.findMany({
      where: { userId: { not: null }, OR: [{ contentPosts: { some: { date: { gte: from, lt: today } } } }, { projects: { some: { timeLogs: { some: { date: { gte: from, lt: today } } } } } }] },
      select: { id: true, userId: true },
    });
    for (const c of active) await send([c.userId!], msg(k("Your monthly recap is ready")), `/recap/${c.id}/${period}`, msg(k("See what we made for you last month.")));
  }

  // 6b. Monthly bills (rent, internet, software) are added to the money list on their day.
  const bills = (await db.recurringCost.findMany({ where: { active: true } })).filter((r) => recurringDue(r, now));
  for (const b of bills) {
    await db.transaction.create({ data: { type: "EXPENSE", side: b.side, category: b.category, amountUsd: b.amountUsd, date: now, note: b.label } });
    await db.recurringCost.update({ where: { id: b.id }, data: { lastPeriod: periodKey(now) } });
  }
  if (bills.length) {
    const owners = (await db.user.findMany({ where: { active: true, role: "OWNER" }, select: { id: true } })).map((o) => o.id);
    await send(owners, msg(k("Added {n} monthly bills: {amount}"), { n: bills.length, amount: usd(bills.reduce((a, b) => a + b.amountUsd, 0)) }), "/admin/finance#recurring", bills.map((b) => b.label).join(", "));
  }

  // 7. A short brief for the owner and managers.
  const [shootsToday, ideas, shootAsks, offAsks, tickets, money] = await Promise.all([
    db.task.count({ where: { status: { not: "DONE" }, dueAt: { gte: today, lt: tomorrow }, OR: [{ role: "VIDEOGRAPHER" }, { location: { not: null } }] } }),
    db.idea.count({ where: { status: "NEW" } }),
    db.shootRequest.count({ where: { status: "REQUESTED" } }),
    db.timeOff.count({ where: { status: "ASKED" } }),
    db.ticket.count({ where: { status: { not: "DONE" } } }),
    db.invoice.aggregate({ where: { status: "OVERDUE" }, _sum: { totalUsd: true } }),
  ]);
  const bosses = await db.user.findMany({ where: { active: true, role: { in: ["OWNER", "MANAGER"] } }, select: { id: true } });
  await send(bosses.map((b) => b.id), msg(k("Morning brief · shoots today: {shoots} · late to collect: {late}"), { shoots: shootsToday, late: usd(money._sum.totalUsd ?? 0) }), "/admin",
    msg(k("Waiting for you · new ideas: {ideas} · shoot requests: {asks} · time off: {off} · support: {tickets}"), { ideas, asks: shootAsks, off: offAsks, tickets }));

  await db.activity.create({ data: { key: k("Morning run: {late} invoices marked late, {sent} reminders sent"), vars: { late: nowLate.length, sent }, href: "/admin/notifications" } });
  return { ran: true as const, key, newlyLate: nowLate.length, sent };
}
