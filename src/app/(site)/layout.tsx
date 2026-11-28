import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { getDict, isRtl } from "@/lib/i18n";
import { getSession } from "@/lib/auth";
import { InstallButton } from "@/components/app/InstallButton";
import { CONTACT, shoshiWhatsApp } from "@/lib/contact";
import { JsonLd } from "@/components/site/JsonLd";
import { SiteNavLink } from "@/components/site/SiteNavLink";

const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { t, locale } = await getDict();
  const s = await getSession();
  const links: [string, string][] = [
    ["/production", t.nav.production], ["/dev", t.nav.dev], ["/packages", t.nav.packages], ["/work", t.nav.work],
    ["/about", t.more.about], ["/contact", t.more.contactUs], ["/quote", t.nav.quote],
  ];
  const account = s
    ? <Link className="btn-d btn-sm" href={s.role === "CLIENT" ? "/portal" : "/admin"}>{s.role === "CLIENT" ? t.nav.portal : t.nav.office}</Link>
    : <Link className="btn-d btn-sm" href="/login">{t.nav.login}</Link>;
  return (
    <div dir={isRtl(locale) ? "rtl" : "ltr"} lang={locale === "ku" ? "ckb" : locale}>
      <div id="sprog" aria-hidden />
      <div className="gridbg rails min-h-screen">
        <div className="site-head">
          <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
            <Logo />
            <nav className="hidden items-center gap-6 text-sm font-semibold lg:flex">
              {links.map(([href, label]) => <SiteNavLink key={href} href={href} label={label} />)}
            </nav>
            <div className="hidden items-center gap-3 lg:flex">
              <LangSwitch current={locale} />
              {account}
            </div>
            <details className="menu relative lg:hidden">
              <summary aria-label={t.band.menu} className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border-2 border-ink bg-white transition hover:bg-panel">
                <span className="bars grid w-5 gap-[3px]" aria-hidden><i className="bg-teal" /><i className="bg-orange" /><i className="bg-yellow" /></span>
              </summary>
              <div className="menu-panel absolute end-0 top-14 z-40 w-[min(84vw,320px)] rounded-3xl border-2 border-ink bg-white p-4 shadow-[8px_8px_0_var(--color-yellow)]">
                <nav className="grid gap-0.5 text-base font-bold">
                  {links.map(([href, label]) => <Link key={href} href={href} className="rounded-xl px-3 py-2.5 hover:bg-panel hover:text-orange">{label}</Link>)}
                </nav>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <LangSwitch current={locale} />
                  {account}
                </div>
              </div>
            </details>
          </header>
        </div>
        <main className="mx-auto max-w-6xl px-6 pb-16">{children}</main>
        <section className="mx-auto max-w-6xl px-6 pb-16">
          <div className="reveal pop relative overflow-hidden rounded-[34px_28px_38px_26px] bg-ink px-6 py-12 text-center text-white md:px-12">
            <svg className="float-a pointer-events-none absolute -start-6 -top-6 h-28 w-28 text-teal opacity-90" viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" strokeWidth="14" /></svg>
            <svg className="float-b pointer-events-none absolute -bottom-8 end-10 h-24 w-24 text-orange" viewBox="0 0 100 100" aria-hidden><rect x="18" y="18" width="64" height="64" rx="12" fill="currentColor" /></svg>
            <svg className="spin-slow pointer-events-none absolute end-6 top-6 h-14 w-14 text-yellow" viewBox="0 0 100 100" aria-hidden><path d="M50 8 L58 42 L92 50 L58 58 L50 92 L42 58 L8 50 L42 42 Z" fill="currentColor" /></svg>
            <h2 className="relative mx-auto max-w-2xl text-[clamp(28px,4.4vw,46px)] font-black leading-tight">{t.band.title}</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-[#cfd6da]">{t.band.sub}</p>
            <div className="relative mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/register" className="btn-o shine px-6 py-3 text-base">{t.hero.c2}</Link>
              <Link href="/book" className="btn bg-yellow px-6 py-3 text-base text-ink hover:bg-white">{t.book.cta}</Link>
              <a href={shoshiWhatsApp()} className="btn border-2 border-white/70 px-6 py-3 text-base text-white hover:bg-white hover:text-ink">{t.band.wa}</a>
            </div>
          </div>
        </section>
        <JsonLd data={{
          "@context": "https://schema.org", "@type": "ProfessionalService", name: "Shoshi", alternateName: ["Shoshi Production", "Shoshi Dev"],
          url: SITE_URL, logo: `${SITE_URL}/logo-color.png`, image: `${SITE_URL}/icon-512.png`, telephone: CONTACT.phone, email: CONTACT.email,
          address: { "@type": "PostalAddress", addressLocality: "Erbil", addressRegion: "Kurdistan Region", addressCountry: "IQ" },
          areaServed: ["Kurdistan Region", "Iraq"], availableLanguage: ["ckb", "ar", "en"], priceRange: "$$",
          knowsAbout: ["Video production", "Video editing", "Graphic design", "Web development", "Mobile apps", "Business software"],
        }} />
      </div>
      <footer className="border-t-[6px] border-yellow bg-ink pt-10 pb-6 text-sm text-[#cfd6da]">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 md:grid-cols-3">
          <div><Logo white h={40} /><p className="mt-3 max-w-xs">{t.footer}</p></div>
          <div>
            <b className="text-white">{t.contact}</b>
            <p className="mt-2" dir="ltr">WhatsApp: {CONTACT.phone}</p>
            <p dir="ltr">{CONTACT.email}</p>
            <p>{t.more.address}</p>
          </div>
          <div className="flex flex-col gap-1">
            <Link href="/packages">{t.nav.packages}</Link>
            <Link href="/work">{t.nav.work}</Link>
            <Link href="/about">{t.more.about}</Link>
            <Link href="/contact">{t.more.contactUs}</Link>
            <Link href="/careers">{t.jobs.kick}</Link>
            <Link href="/quote">{t.nav.quote}</Link>
            <Link href="/book">{t.book.cta}</Link>
            <Link href="/login">{t.nav.login}</Link>
            <InstallButton className="btn-o btn-sm mt-2" label="Install the Shoshi app" />
          </div>
        </div>
        <div className="foot-word mx-auto mt-10 max-w-6xl overflow-hidden px-6" aria-hidden dir="ltr">{"SHOSHI".split("").map((c, i) => <span key={i}>{c}</span>)}</div>
        <p className="mx-auto mt-4 max-w-6xl px-6 text-xs text-[#8d989f]" dir="ltr">© {new Date().getFullYear()} Shoshi · Production · Dev</p>
      </footer>
      <a href={shoshiWhatsApp()} className="fixed bottom-5 end-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg transition hover:scale-110" aria-label="WhatsApp">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>
      </a>
    </div>
  );
}
