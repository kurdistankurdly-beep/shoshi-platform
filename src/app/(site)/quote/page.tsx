import { getDict } from "@/lib/i18n";
import { QuoteForm } from "./QuoteForm";
export const metadata = { title: "Get a quote" };
export default async function Quote() {
  const { t, locale } = await getDict();
  const flat = Object.fromEntries(Object.entries(t).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  return <div className="py-8"><QuoteForm t={flat} locale={locale} /></div>;
}
