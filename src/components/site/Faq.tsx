import { getDict } from "@/lib/i18n";
import { JsonLd } from "./JsonLd";

/** Common questions, open one at a time. Also tells Google the questions and answers. */
export async function Faq() {
  const { t } = await getDict();
  return (
    <section className="mt-14" id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title" className="sec-h reveal mb-6 text-3xl font-black">{t.faq.title}</h2>
      <div className="grid items-start gap-3 md:grid-cols-2">
        {t.faq.items.map(([q, a], i) => (
          <details key={i} style={{ "--d": `${(i % 2) * 0.08 + Math.floor(i / 2) * 0.05}s` } as React.CSSProperties} className="reveal group rounded-2xl border border-line bg-white p-4 open:border-teal">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-3 font-bold">
              {q}<span aria-hidden className="text-xl leading-none text-orange transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-sm text-ink-2">{a}</p>
          </details>
        ))}
      </div>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: t.faq.items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }} />
    </section>
  );
}
