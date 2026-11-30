import { pageMeta } from "@/lib/og";
import { getDict } from "@/lib/i18n";
import { QuoteForm } from "./QuoteForm";
import { PageHead } from "@/components/site/PageHead";
import { CONTACT } from "@/lib/contact";
export const metadata = pageMeta("Get a quote", "Tell Shoshi about your video, design, website or app and get a clear price within one working day.");
export default async function Quote() {
  const { t, locale } = await getDict();
  const flat = Object.fromEntries(Object.entries(t).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  return <><PageHead kick={t.heads.quote} title={t.quoteTitle} sub={t.heads.quoteSub} tone="o" accent="text-orange" /><div className="reveal pb-8"><QuoteForm t={flat} q={t.quoteQ} locale={locale} wa={CONTACT.phone.replace(/\D/g, "")} /></div></>;
}
