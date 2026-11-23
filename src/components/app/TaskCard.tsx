import Link from "next/link";
import type { Task, Project, User } from "@prisma/client";
import { asRepeat, REPEAT_LABEL } from "@/lib/repeat";
import { moveTask, startTimer, stopTimer, toggleCheck } from "@/app/actions/admin";
import { isLate } from "@/lib/format";
import { getAdminT } from "@/lib/admin-i18n";
import { PRIORITY_LABEL } from "@/lib/constants";

type T = Task & { project: Project | null; assignee: User | null };

export async function TaskCard({ t, showWho = false, me }: { t: T; showWho?: boolean; me?: { id: string; timerTaskId: string | null } }) {
  const L = await getAdminT();
  const tr = L.t;
  const [back, fwd] = L.dir === "rtl" ? ["→", "←"] : ["←", "→"];
  const list = (t.checklist as { text: string; done: boolean }[] | null) ?? [];
  const late = t.status !== "DONE" && isLate(t.dueAt);
  const next = t.status === "TODO" ? "IN_PROGRESS" : t.status === "IN_PROGRESS" ? "DONE" : null;
  return (
    <div data-task={t.id} className={`rounded-xl border-s-[5px] bg-white p-3 shadow-[0_1px_0_var(--color-line)] ${t.side === "DEV" ? "border-s-orange" : "border-s-teal"}`}>
      <div className="flex items-start justify-between gap-2">
        <b className="text-sm">{t.title}</b>
        {(t.priority === "HIGH" || t.priority === "URGENT") && <span className={t.priority === "URGENT" ? "pill-r" : "pill-o"}>{tr(PRIORITY_LABEL[t.priority])}</span>}
      </div>
      {t.details && <p className="mt-1 text-xs text-ink-2">{t.details}</p>}
      {t.location && <p className="mt-1 text-xs text-ink-2"><a className="hover:text-teal-d hover:underline" target="_blank" rel="noopener" href={/^https?:\/\//.test(t.location) ? t.location : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.location)}`}>{tr("Location: {p}", { p: t.location })} ↗</a></p>}
      {list.length > 0 && (
        <div className="mt-2 space-y-1">
          {list.map((c, i) => (
            <form key={i} action={toggleCheck} className="flex items-center gap-2 text-xs">
              <input type="hidden" name="id" value={t.id} /><input type="hidden" name="i" value={i} />
              <button className={`h-4 w-4 shrink-0 rounded border-2 ${c.done ? "border-teal bg-teal" : "border-line"}`} aria-label={c.done ? tr("Mark not done") : tr("Mark done")} />
              <span className={c.done ? "text-ink-2 line-through" : ""}>{c.text}</span>
            </form>
          ))}
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
        {t.project && <Link href={`/admin/projects/${t.project.id}`} className="font-semibold hover:text-orange">{t.project.title}</Link>}
        {t.dueAt && <span className={late ? "pill-r" : t.status === "DONE" ? "pill-g" : "pill-k"}>{t.status === "DONE" ? tr("Done") : late ? tr("Late · {d}", { d: L.dateTime(t.dueAt) }) : L.dateTime(t.dueAt)}</span>}
        {showWho && t.assignee && <span className="pill-k">{t.assignee.name}</span>}
        {asRepeat(t.repeat) && <span className="pill-t" title={tr("Repeats")}>↻ {tr(REPEAT_LABEL[asRepeat(t.repeat)!])}</span>}
        <span className="ms-auto flex gap-1">
          {me && t.status !== "DONE" && (t.assigneeId === me.id || !t.assigneeId) && (me.timerTaskId === t.id ? (
            <form action={stopTimer}><button className="rounded-md bg-orange px-2 py-0.5 font-bold text-white">■ {tr("Stop timer")}</button></form>
          ) : (
            <form action={startTimer}><input type="hidden" name="taskId" value={t.id} /><button className="rounded-md border border-line px-2 py-0.5 font-bold" title={tr("Start timer")} aria-label={tr("Start timer")}>⏱</button></form>
          ))}
          {t.status !== "TODO" && (
            <form action={moveTask}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="status" value={t.status === "DONE" ? "IN_PROGRESS" : "TODO"} /><button className="rounded-md border border-line px-2 py-0.5 font-bold" aria-label={tr("Move back")}>{back}</button></form>
          )}
          {next && (
            <form action={moveTask}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="status" value={next} /><button className="rounded-md border border-line bg-white px-2 py-0.5 font-bold">{next === "DONE" ? `${tr("Done")} ✓` : `${tr("Start")} ${fwd}`}</button></form>
          )}
        </span>
      </div>
    </div>
  );
}
