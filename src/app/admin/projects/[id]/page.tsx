import Link from "next/link";
import { FileInput } from "@/components/app/FileInput";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Stages } from "@/components/app/Stages";
import { ReviewPlayer } from "@/components/app/ReviewPlayer";
import { TaskCard } from "@/components/app/TaskCard";
import { Submit } from "@/components/app/Submit";
import { billProject, createTask, staffComment, updateProject, uploadProjectFiles } from "@/app/actions/admin";
import { billingState } from "@/lib/billing";
import { projectProfits } from "@/lib/finance";
import { INVOICE_STATUS_LABEL, ROLE_LABEL, SIDE_LABEL } from "@/lib/constants";
import { k } from "@/lib/admin-dict";

const KIND = { deliverable: k("Final"), draft: k("Draft"), internal: k("Internal"), reference: k("Reference"), studio: k("Studio"), brand: k("Brand") } as Record<string, string>;
import { bytes, usd } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { getPortalDict } from "@/lib/portal-i18n";

export default async function AdminProject({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff();
  const L = await getAdminT();
  const { t, hours } = L;
  const { p: pd } = await getPortalDict();
  const { id } = await params;
  const p = await db.project.findUnique({
    where: { id },
    include: {
      client: true, manager: true, package: true,
      files: { include: { uploader: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      comments: { include: { author: true }, orderBy: { createdAt: "asc" } },
      tasks: { include: { project: true, assignee: true }, orderBy: [{ status: "asc" }, { dueAt: "asc" }] },
      timeLogs: { include: { user: true }, orderBy: { date: "desc" } },
      invoices: { orderBy: { issuedAt: "asc" } },
    },
  });
  if (!p) notFound();
  const admin = ADMIN_ROLES.includes(user.role);
  const [money] = admin ? await projectProfits({ id }) : [null];
  const staff = await db.user.findMany({ where: { role: { not: "CLIENT" }, active: true }, orderBy: { name: "asc" } });
  const byPerson = new Map<string, number>();
  p.timeLogs.forEach((l) => byPerson.set(l.user.name, (byPerson.get(l.user.name) ?? 0) + l.minutes));
  const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
  // Project timeline: everything that happened, newest first, built from what the project already holds.
  type Ev = { at: Date; text: string; c: string };
  const events: Ev[] = [
    { at: p.createdAt, text: t("Project started"), c: "bg-ink" },
    ...p.comments.map((c) => ({ at: c.createdAt, text: t("{name} commented", { name: c.author?.name ?? p.client.company }), c: "bg-teal" })),
    ...p.files.map((f) => ({ at: f.createdAt, text: t("File added: {f}", { f: f.uploader ? `${f.name} · ${f.uploader.name}` : f.name }), c: "bg-yellow" })),
    ...p.tasks.filter((x) => x.completedAt).map((x) => ({ at: x.completedAt as Date, text: t("{name} finished “{task}”", { name: x.assignee?.name ?? "", task: x.title }), c: "bg-good" })),
    ...p.invoices.flatMap((i) => [{ at: i.issuedAt, text: t("Invoice {no} sent", { no: i.number }), c: "bg-orange" }, ...(i.paidAt ? [{ at: i.paidAt, text: t("Invoice {no} paid", { no: i.number }), c: "bg-good" }] : [])]),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  const evRow = (e: Ev, i: number) => (
    <li key={i} className="relative ps-6">
      <span className={`absolute start-0 top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${e.c}`} aria-hidden />
      <span className="block text-sm font-semibold">{e.text}</span>
      <span className="block text-xs text-ink-2">{L.dateTime(e.at)}</span>
    </li>
  );

  return (
    <>
      <PageHead title={p.title} sub={<>{p.code} · {admin ? <Link href={`/admin/clients/${p.clientId}`} className="font-semibold hover:text-orange">{p.client.company}</Link> : p.client.company} · {t(SIDE_LABEL[p.side])}{p.package && ` · ${p.package.nameEn}`}</>}>
        {p.client.phone && <a className="btn-k btn-sm" target="_blank" href={`https://wa.me/${p.client.phone.replace(/\D/g, "")}`}>{t("WhatsApp client")}</a>}
      </PageHead>
      <div className="card mb-5">
        <Stages side={p.side} stage={p.stage} labels={pd.stages[p.side]} />
        <form action={updateProject} className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <input type="hidden" name="id" value={p.id} />
          <span className="text-sm font-bold">{t("Move to stage")}</span>
          <select name="stage" defaultValue={p.stage} className="input w-auto py-1.5" aria-label={t("Stage")}>{pd.stages[p.side].map((s, i) => <option key={s} value={i}>{s}</option>)}</select>
          <Submit className="btn-d btn-sm">{t("Update")}</Submit>
          <span className="text-xs text-ink-2">{t("The client gets a notification. Moving to \"{s}\" asks them to review.", { s: pd.stages[p.side][pd.stages[p.side].length - 2] })}</span>
        </form>
      </div>
      <div className="card mb-5">
        <div className="card-title">{t("Review and client comments")}</div>
        <ReviewPlayer
          projectId={p.id}
          files={p.files.filter((f) => f.kind !== "internal")}
          comments={p.comments.map((c) => ({ id: c.id, body: c.body, atSecond: c.atSecond, x: c.x, y: c.y, fileId: c.fileId, author: c.author.role === "CLIENT" ? `${c.author.name} (${t("client")})` : c.author.name, mine: c.author.id === user.id, when: L.dateTime(c.createdAt) }))}
          action={staffComment}
          text={pd.player}
        />
      </div>
      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <div className="grid content-start gap-3">
          <h2 className="text-lg font-black">{t("Tasks")}</h2>
          {p.tasks.map((x) => <TaskCard key={x.id} me={user} t={x} showWho />)}
          <form action={createTask} className="card">
            <div className="card-title">{t("Add task")}</div>
            <input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="side" value={p.side === "BOTH" ? "PRODUCTION" : p.side} />
            <input name="title" className="input" placeholder={t("What needs doing")} aria-label={t("Task title")} required />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <select name="assigneeId" className="input" aria-label={t("Assign to")}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name} · {t(ROLE_LABEL[s.role])}</option>)}</select>
              <input name="dueAt" type="datetime-local" className="input" aria-label={t("Due")} />
              <select name="priority" className="input" aria-label={t("Priority")}><option value="NORMAL">{t("Normal")}</option><option value="HIGH">{t("High")}</option><option value="URGENT">{t("Urgent")}</option><option value="LOW">{t("Low")}</option></select>
              <input name="location" className="input" placeholder={t("Location")} aria-label={t("Location")} />
            </div>
            <textarea name="checklist" className="input mt-2" placeholder={t("Checklist, one item per line (optional)")} aria-label={t("Checklist")} />
            <div className="mt-2"><Submit>{t("Add task")}</Submit></div>
          </form>
          <div className="card" id="timeline">
            <div className="card-title">{t("Project timeline")}</div>
            <ol className="timeline relative grid gap-3">{events.slice(0, 8).map(evRow)}</ol>
            {events.length > 8 && (
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-bold text-orange-d">{t("Show all ({n})", { n: events.length })}</summary>
                <ol className="timeline relative mt-3 grid gap-3">{events.slice(8).map((e, i) => evRow(e, i + 8))}</ol>
              </details>
            )}
          </div>
        </div>
        <div className="grid content-start gap-5">
          {money && (
            <div className="card">
              <div className="card-title">{t("Profit")} {money.overBudget && <span className="pill-r">{t("Over budget")}</span>}</div>
              <dl className="grid grid-cols-2 gap-y-1 text-sm">
                <dt>{t("Price")}</dt><dd className="num text-end">{usd(money.price)}</dd>
                <dt>{t("Staff hours")}</dt><dd className="num text-end">{p.budgetHours ? t("{a} of {b} h", { a: money.hoursUsed.toFixed(1), b: p.budgetHours }) : hours(money.hoursUsed * 60)}</dd>
                <dt>{t("Cost")}</dt><dd className="num text-end">{usd(money.cost)}</dd>
                <dt className="font-bold">{t("Profit")}</dt><dd className={`num text-end font-extrabold ${money.profit < 0 ? "text-bad" : "text-good"}`}>{usd(money.profit)}</dd>
              </dl>
              {p.budgetHours > 0 && <div className={`bar mt-3 ${money.hoursUsed > p.budgetHours ? "o" : ""}`}><i style={{ width: `${Math.min(100, (money.hoursUsed / p.budgetHours) * 100)}%` }} /></div>}
              <div className="mt-3 space-y-0.5 text-xs text-ink-2">{[...byPerson].map(([n, m]) => <div key={n} className="flex justify-between"><span>{n}</span><span>{hours(m)}</span></div>)}</div>
              <form action={updateProject} className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3">
                <input type="hidden" name="id" value={p.id} /><input type="hidden" name="stage" value={p.stage} />
                <label className="text-xs font-bold">{t("Price")}<input name="priceUsd" type="number" defaultValue={p.priceUsd} className="input mt-1 py-1.5" /></label>
                <label className="text-xs font-bold">{t("Hours")}<input name="budgetHours" type="number" defaultValue={p.budgetHours} className="input mt-1 py-1.5" /></label>
                <label className="text-xs font-bold">{t("Extras $")}<input name="extraCostUsd" type="number" defaultValue={p.extraCostUsd} className="input mt-1 py-1.5" /></label>
                <label className="col-span-3 text-xs font-bold">{t("Due")}<input name="dueDate" type="date" defaultValue={iso(p.dueDate)} className="input mt-1 py-1.5" /></label>
                <div className="col-span-3"><Submit className="btn-k btn-sm">{t("Save")}</Submit></div>
              </form>
            </div>
          )}
          {money && (() => {
            const b = billingState(p.priceUsd, p.invoices);
            return (
              <div className="card" id="billing">
                <div className="card-title">{t("Billing")} {p.priceUsd > 0 && (b.left === 0 ? <span className="pill-g">{t("All billed")}</span> : <span className="pill-y">{t("{a} not billed yet", { a: usd(b.left) })}</span>)}</div>
                <dl className="grid grid-cols-2 gap-y-1 text-sm">
                  <dt>{t("Billed")}</dt><dd className="num text-end">{usd(b.invoiced)}</dd>
                  <dt>{t("Paid")}</dt><dd className="num text-end text-good">{usd(b.paid)}</dd>
                </dl>
                {p.invoices.length > 0 && (
                  <ul className="mt-2 divide-y divide-line border-t border-line text-sm">
                    {p.invoices.map((i) => (
                      <li key={i.id} className="flex items-center justify-between gap-2 py-1.5">
                        <a href={`/invoice/${i.id}`} className="font-semibold hover:text-orange">{i.number}</a>
                        <span className="num">{usd(i.totalUsd)}</span>
                        <span className={i.status === "PAID" ? "pill-g" : i.status === "OVERDUE" ? "pill-r" : "pill-y"}>{t(INVOICE_STATUS_LABEL[i.status])}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {b.deposit > 0 && <form action={billProject}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="kind" value="deposit" /><Submit className="btn-o btn-sm">{t("Bill 50% deposit ({a})", { a: usd(b.deposit) })}</Submit></form>}
                  {b.left > 0 && <form action={billProject}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="kind" value="rest" /><Submit className={b.deposit ? "btn-ghost btn-sm" : "btn-o btn-sm"}>{t("Bill the rest ({a})", { a: usd(b.left) })}</Submit></form>}
                </div>
              </div>
            );
          })()}
          <div className="card">
            <div className="card-title">{t("Files")}</div>
            <ul className="space-y-1 text-sm">
              {p.files.map((f) => (
                <li key={f.id} className="flex justify-between gap-2">
                  <a href={`/files/${f.id}`} target="_blank" className="truncate font-semibold text-teal-d hover:underline">{f.name}</a>
                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-ink-2">{f.approved && <span className="pill-g">{t("Approved")}</span>}<span className="pill-k">{t(KIND[f.kind] ?? f.kind)}</span>{bytes(f.size)}</span>
                </li>
              ))}
            </ul>
            <form action={uploadProjectFiles} className="mt-3 space-y-2">
              <input type="hidden" name="projectId" value={p.id} />
              <FileInput name="files" multiple aria-label={t("Files")} />
              <div className="flex gap-2">
                <select name="kind" className="input w-auto py-1.5" aria-label={t("File type")}><option value="deliverable">{t("Deliverable (client sees)")}</option><option value="draft">{t("Draft for review (client sees)")}</option><option value="internal">{t("Internal (team only)")}</option></select>
                <Submit className="btn-d btn-sm" pending={t("Uploading…")}>{t("Upload")}</Submit>
              </div>
            </form>
          </div>
          <div className="card">
            <div className="card-title">{t("Brief")}</div>
            <form action={updateProject}>
              <input type="hidden" name="id" value={p.id} /><input type="hidden" name="stage" value={p.stage} />
              <textarea name="brief" defaultValue={p.brief ?? ""} className="input min-h-32" aria-label={t("Brief")} />
              <div className="mt-2"><Submit className="btn-k btn-sm">{t("Save brief")}</Submit></div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
