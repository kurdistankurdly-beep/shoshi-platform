import Link from "next/link";
import { getDict } from "@/lib/i18n";
import { ContactForm } from "./ContactForm";
import { CONTACT, shoshiWhatsApp } from "@/lib/contact";
import { PageHead } from "@/components/site/PageHead";

const I = { pin: "M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z", clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 10.4 3.5 2.1-.9 1.5L11 13V7h2z", mail: "M3 5h18v14H3zm2 2v.5l7 4.5 7-4.5V7l-7 4.5z" };
const Ico = ({ d, c }: { d: string; c: string }) => <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${c}`}><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden><path d={d} /></svg></span>;

export const metadata = { title: "Contact", description: "Call, WhatsApp or write to Shoshi in Erbil. We answer within one working day." };

export default async function Contact() {
  const { t } = await getDict();
  const m = t.more;
  return (
    <>
    <PageHead kick={t.heads.contact} title={m.contactTitle} sub={m.contactP} tone="t" accent="text-teal" />
    <div className="grid gap-8 pb-8 md:grid-cols-[1.3fr_1fr]">
      <div className="reveal">
        <ContactForm m={m} prod={t.nav.production} dev={t.nav.dev} />
      </div>
      <aside className="flex flex-col gap-4">
        <a href={shoshiWhatsApp()} style={{ "--d": ".1s", "--lift": "var(--color-yellow)" } as React.CSSProperties} className="reveal lift relative block overflow-hidden rounded-[28px] bg-ink p-6 text-white">
          <svg className="float-a pointer-events-none absolute -end-5 -top-5 h-24 w-24 text-[#25d366] opacity-30" viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" strokeWidth="14" /></svg>
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#25d366]"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm4.5 12.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z" /></svg></span>
          <h2 className="mt-4 text-sm font-bold uppercase tracking-widest text-white/60">WhatsApp</h2>
          <p className="mt-1 text-2xl font-black" dir="ltr">{CONTACT.phone}</p>
          <p className="mt-1 text-sm text-white/70">{t.band.wa} {"→"}</p>
        </a>
        <Link href="/book" style={{ "--d": ".15s", "--lift": "var(--color-teal)" } as React.CSSProperties} className="reveal lift group flex items-center gap-4 rounded-[28px] border-2 border-ink bg-yellow p-5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink text-xl text-white transition-transform group-hover:-rotate-6" aria-hidden>☎</span>
          <span><span className="block text-sm font-bold text-ink/70">{t.book.nudge}</span><b className="text-lg font-black">{t.book.cta} {"→"}</b></span>
        </Link>
        <div style={{ "--d": ".2s" } as React.CSSProperties} className="reveal grid gap-4 rounded-[28px] border-2 border-line bg-white p-6">
          <h2 className="text-lg font-black">{m.visit}</h2>
          <div className="flex items-center gap-3"><Ico d={I.pin} c="bg-teal-l text-teal-d" /><p className="font-semibold">{m.address}</p></div>
          <div className="flex items-center gap-3"><Ico d={I.clock} c="bg-orange-l text-orange-d" /><p className="text-ink-2">{m.hours}</p></div>
          <div className="flex items-center gap-3"><Ico d={I.mail} c="bg-yellow-l text-[#8a6a0a]" /><a className="font-semibold text-teal-d hover:underline" dir="ltr" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></div>
        </div>
      </aside>
    </div>
    </>
  );
}
