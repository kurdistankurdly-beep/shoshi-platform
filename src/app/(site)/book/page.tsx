import { pageMeta } from "@/lib/og";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { PageHead } from "@/components/site/PageHead";
import { CALL_TIMES, callDays, isClosedDay, slotOpen } from "@/lib/booking";
import { dayStatus } from "@/lib/shoots";
import { shootLoad } from "@/lib/shoot-load";
import { shoshiWhatsApp } from "@/lib/contact";
import { BookForm, type BookDay } from "./BookForm";

export const dynamic = "force-dynamic";
export const metadata = pageMeta("Book a free call", "Pick a time and Shoshi calls you for 20 minutes, free, to talk about your video, design, website or app.");

export default async function Book({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { t, locale } = await getDict();
  const b = t.book;
  const now = new Date();
  const keys = callDays(now);
  const from = new Date(`${keys[0]}T00:00:00+03:00`);
  const to = new Date(new Date(`${keys[keys.length - 1]}T00:00:00+03:00`).getTime() + 864e5);
  const [taken, load] = await Promise.all([
    db.lead.findMany({ where: { callAt: { gte: from, lt: to } }, select: { callAt: true } }),
    shootLoad(from, to),
  ]);
  const takenSet = new Set(taken.map((x) => x.callAt!.getTime()));
  const tag = locale === "ku" ? "ckb-IQ" : locale === "ar" ? "ar-IQ" : "en-GB";
  const fmt = (day: string, o: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00+03:00`).toLocaleDateString(tag, { timeZone: "Asia/Baghdad", numberingSystem: "latn", ...o });
  const days: BookDay[] = keys.map((day, i) => {
    const open = CALL_TIMES.filter((tm) => { const at = slotOpen(day, tm, now); return at && !takenSet.has(at.getTime()); });
    const local = new Date(`${day}T12:00:00`);
    const shoot = dayStatus(local, load.load.get(day) ?? 0, load.capacity, load.away.get(day) ?? 0);
    return {
      day, open, closed: isClosedDay(day), today: i === 0, shoot,
      wd: fmt(day, { weekday: "short" }), num: fmt(day, { day: "numeric" }), mon: fmt(day, { month: "short" }), long: fmt(day, { weekday: "long", day: "numeric", month: "long" }),
    };
  });
  if (days[0] && !days[0].open.length) days.shift(); // late in the day: no times left today
  const want = (await searchParams).d;
  const first = days.find((d) => d.day === want && d.open.length) ?? days.find((d) => d.open.length);
  return (
    <>
      <PageHead kick={b.kick} title={b.title} sub={b.sub} tone="o" accent="text-orange">
        <ul className="grid gap-2">
          {b.perks.map((p, i) => (
            <li key={p} className="flex items-center gap-2 rounded-full border-2 border-ink bg-white px-4 py-2 text-sm font-bold" style={{ boxShadow: `4px 4px 0 var(--color-${["teal", "orange", "yellow"][i]})` }}>
              <span aria-hidden>{["☎", "✓", "★"][i]}</span>{p}
            </li>
          ))}
        </ul>
      </PageHead>
      <BookForm days={days} initial={first?.day ?? ""} b={b} prod={t.nav.production} dev={t.nav.dev} wa={shoshiWhatsApp()} />
    </>
  );
}
