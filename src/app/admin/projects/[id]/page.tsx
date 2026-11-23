import { FileInput } from "@/components/app/FileInput";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff, ADMIN_ROLES } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Stages } from "@/components/app/Stages";
import { ReviewPlayer } from "@/components/app/ReviewPlayer";
import { TaskCard } from "@/components/app/TaskCard";
import { Submit } from "@/components/app/Submit";
import { createTask, staffComment, updateProject, uploadProjectFiles } from "@/app/actions/admin";
import { projectProfits } from "@/lib/finance";
import { ROLE_LABEL, SIDE_LABEL, STAGES } from "@/lib/constants";
import { bytes, dateTime, hours, usd } from "@/lib/format";

export default async function AdminProject({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff();
  const { id } = await params;
  const p = await db.project.findUnique({
    where: { id },
    include: {
      client: true, manager: true, package: true,
      files: { orderBy: { createdAt: "desc" } },
      comments: { include: { author: true }, orderBy: { createdAt: "asc" } },
      tasks: { include: { project: true, assignee: true }, orderBy: [{ status: "asc" }, { dueAt: "asc" }] },
      timeLogs: { include: { user: true }, orderBy: { date: "desc" } },
    },
  });
  if (!p) notFound();
  const admin = ADMIN_ROLES.includes(user.role);
  const [money] = admin ? await projectProfits({ id }) : [null];
  const staff = await db.user.findMany({ where: { role: { not: "CLIENT" }, active: true }, orderBy: { name: "asc" } });
  const byPerson = new Map<string, number>();
  p.timeLogs.forEach((l) => byPerson.set(l.user.name, (byPerson.get(l.user.name) ?? 0) + l.minutes));
  const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

  return (
    <>
      <PageHead title={p.title} sub={<>{p.code} · {p.client.company} · {SIDE_LABEL[p.side]}{p.package && ` · ${p.package.nameEn}`}</>}>
        {p.client.phone && <a className="btn-k btn-sm" target="_blank" href={`https://wa.me/${p.client.phone.replace(/\D/g, "")}`}>WhatsApp client</a>}
      </PageHead>
      <div className="card mb-5">
        <Stages side={p.side} stage={p.stage} />
        <form action={updateProject} className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <input type="hidden" name="id" value={p.id} />
          <span className="text-sm font-bold">Move to stage</span>
          <select name="stage" defaultValue={p.stage} className="input w-auto py-1.5" aria-label="Stage">{STAGES[p.side].map((s, i) => <option key={s} value={i}>{s}</option>)}</select>
          <Submit className="btn-d btn-sm">Update</Submit>
          <span className="text-xs text-ink-2">The client gets a notification. Moving to &quot;{STAGES[p.side][STAGES[p.side].length - 2]}&quot; asks them to review.</span>
        </form>
      </div>
      <div className="card mb-5">
        <div className="card-title">Review and client comments</div>
        <ReviewPlayer
          projectId={p.id}
          files={p.files.filter((f) => f.kind !== "internal")}
          comments={p.comments.map((c) => ({ id: c.id, body: c.body, atSecond: c.atSecond, x: c.x, y: c.y, fileId: c.fileId, author: c.author.role === "CLIENT" ? `${c.author.name} (client)` : c.author.name, mine: c.author.id === user.id, when: dateTime(c.createdAt) }))}
          action={staffComment}
        />
      </div>
      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <div className="grid content-start gap-3">
          <h2 className="text-lg font-black">Tasks</h2>
          {p.tasks.map((t) => <TaskCard key={t.id} t={t} showWho />)}
          <form action={createTask} className="card">
            <div className="card-title">Add task</div>
            <input type="hidden" name="projectId" value={p.id} /><input type="hidden" name="side" value={p.side === "BOTH" ? "PRODUCTION" : p.side} />
            <input name="title" className="input" placeholder="What needs doing" aria-label="Task title" required />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <select name="assigneeId" className="input" aria-label="Assign to">{staff.map((s) => <option key={s.id} value={s.id}>{s.name} · {ROLE_LABEL[s.role]}</option>)}</select>
              <input name="dueAt" type="datetime-local" className="input" aria-label="Due" />
              <select name="priority" className="input" aria-label="Priority"><option value="NORMAL">Normal</option><option value="HIGH">High</option><option value="URGENT">Urgent</option><option value="LOW">Low</option></select>
              <input name="location" className="input" placeholder="Location" aria-label="Location" />
            </div>
            <textarea name="checklist" className="input mt-2" placeholder="Checklist, one item per line (optional)" aria-label="Checklist" />
            <div className="mt-2"><Submit>Add task</Submit></div>
          </form>
        </div>
        <div className="grid content-start gap-5">
          {money && (
            <div className="card">
              <div className="card-title">Profit {money.overBudget && <span className="pill-r">Over budget</span>}</div>
              <dl className="grid grid-cols-2 gap-y-1 text-sm">
                <dt>Price</dt><dd className="num text-end">{usd(money.price)}</dd>
                <dt>Staff hours</dt><dd className="num text-end">{hours(money.hoursUsed * 60)}{p.budgetHours ? ` of ${p.budgetHours} h` : ""}</dd>
                <dt>Cost</dt><dd className="num text-end">{usd(money.cost)}</dd>
                <dt className="font-bold">Profit</dt><dd className={`num text-end font-extrabold ${money.profit < 0 ? "text-bad" : "text-good"}`}>{usd(money.profit)}</dd>
              </dl>
              {p.budgetHours > 0 && <div className={`bar mt-3 ${money.hoursUsed > p.budgetHours ? "o" : ""}`}><i style={{ width: `${Math.min(100, (money.hoursUsed / p.budgetHours) * 100)}%` }} /></div>}
              <div className="mt-3 space-y-0.5 text-xs text-ink-2">{[...byPerson].map(([n, m]) => <div key={n} className="flex justify-between"><span>{n}</span><span>{hours(m)}</span></div>)}</div>
              <form action={updateProject} className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3">
                <input type="hidden" name="id" value={p.id} /><input type="hidden" name="stage" value={p.stage} />
                <label className="text-xs font-bold">Price<input name="priceUsd" type="number" defaultValue={p.priceUsd} className="input mt-1 py-1.5" /></label>
                <label className="text-xs font-bold">Hours<input name="budgetHours" type="number" defaultValue={p.budgetHours} className="input mt-1 py-1.5" /></label>
                <label className="text-xs font-bold">Extras $<input name="extraCostUsd" type="number" defaultValue={p.extraCostUsd} className="input mt-1 py-1.5" /></label>
                <label className="col-span-3 text-xs font-bold">Due<input name="dueDate" type="date" defaultValue={iso(p.dueDate)} className="input mt-1 py-1.5" /></label>
                <div className="col-span-3"><Submit className="btn-k btn-sm">Save</Submit></div>
              </form>
            </div>
          )}
          <div className="card">
            <div className="card-title">Files</div>
            <ul className="space-y-1 text-sm">
              {p.files.map((f) => (
                <li key={f.id} className="flex justify-between gap-2">
                  <a href={`/files/${f.id}`} target="_blank" className="truncate font-semibold text-teal-d hover:underline">{f.name}</a>
                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-ink-2">{f.approved && <span className="pill-g">Approved</span>}<span className="pill-k">{f.kind}</span>{bytes(f.size)}</span>
                </li>
              ))}
            </ul>
            <form action={uploadProjectFiles} className="mt-3 space-y-2">
              <input type="hidden" name="projectId" value={p.id} />
              <FileInput name="files" multiple aria-label="Files" />
              <div className="flex gap-2">
                <select name="kind" className="input w-auto py-1.5" aria-label="File type"><option value="deliverable">Deliverable (client sees)</option><option value="draft">Draft for review (client sees)</option><option value="internal">Internal (team only)</option></select>
                <Submit className="btn-d btn-sm" pending="Uploading…">Upload</Submit>
              </div>
            </form>
          </div>
          <div className="card">
            <div className="card-title">Brief</div>
            <form action={updateProject}>
              <input type="hidden" name="id" value={p.id} /><input type="hidden" name="stage" value={p.stage} />
              <textarea name="brief" defaultValue={p.brief ?? ""} className="input min-h-32" aria-label="Brief" />
              <div className="mt-2"><Submit className="btn-k btn-sm">Save brief</Submit></div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
