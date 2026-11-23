import { db } from "@/lib/db";
import { requireClient } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { getPortalDict, dateIn } from "@/lib/portal-i18n";
import { referralCode, referralPoints } from "@/lib/referral";
import { CopyLink } from "./CopyLink";

export const metadata = { title: "Invite a business" };
const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";

export default async function Refer() {
  const user = await requireClient();
  const { p, locale } = await getPortalDict();
  const x = p.refer;
  const code = await referralCode(user.client.id);
  const url = `${SITE_URL.replace(/\/$/, "")}/r/${code}`;
  const sent = await db.lead.findMany({ where: { referrerId: user.client.id }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, stage: true, createdAt: true } });
  const status = (stage: string) => (stage === "WON" ? ["pill-g", x.status.won] : stage === "LOST" ? ["pill-k", x.status.lost] : ["pill-y", x.status.open]);
  return (
    <>
      <PageHead title={x.title} sub={x.sub} />
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section className="card self-start">
          <p className="mb-4 rounded-xl bg-yellow-l p-3 text-sm font-semibold">{x.how.replace("{n}", String(referralPoints()))}</p>
          <div className="label mt-0">{x.link}</div>
          <CopyLink url={url} copy={x.copy} copied={x.copied} />
          <a className="btn-o mt-4 inline-flex" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(`${x.shareText} ${url}`)}`}>{x.share}</a>
        </section>
        <section className="card self-start">
          <div className="card-title">{x.mine}</div>
          {!sent.length ? <p className="text-sm text-ink-2">{x.empty}</p> : (
            <ul className="divide-y divide-line text-sm">
              {sent.map((l) => {
                const [pill, label] = status(l.stage);
                return (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span><b><bdi>{l.name}</bdi></b> <span className="text-ink-2">· {dateIn(locale, l.createdAt)}</span></span>
                    <span className={pill}>{label}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
