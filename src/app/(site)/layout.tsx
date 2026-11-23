import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { getDict, isRtl } from "@/lib/i18n";
import { getSession } from "@/lib/auth";
import { InstallButton } from "@/components/app/InstallButton";
import { CONTACT, shoshiWhatsApp } from "@/lib/contact";
import { JsonLd } from "@/components/site/JsonLd";

const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { t, locale } = await getDict();
  const s = await getSession();
  return (
    <div dir={isRtl(locale) ? "rtl" : "ltr"} lang={locale === "ku" ? "ckb" : locale}>
      <div className="gridbg rails min-h-screen">
        <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <Logo />
          <nav className="flex flex-wrap gap-5 text-sm font-semibold">
            <Link href="/production" className="hover:text-orange">{t.nav.production}</Link>
            <Link href="/dev" className="hover:text-orange">{t.nav.dev}</Link>
            <Link href="/packages" className="hover:text-orange">{t.nav.packages}</Link>
            <Link href="/work" className="hover:text-orange">{t.nav.work}</Link>
            <Link href="/about" className="hover:text-orange">{t.more.about}</Link>
            <Link href="/contact" className="hover:text-orange">{t.more.contactUs}</Link>
            <Link href="/quote" className="hover:text-orange">{t.nav.quote}</Link>
          </nav>
          <div className="flex items-center gap-3">
            <LangSwitch current={locale} />
            {s ? (
              <Link className="btn-d btn-sm" href={s.role === "CLIENT" ? "/portal" : "/admin"}>{s.role === "CLIENT" ? t.nav.portal : t.nav.office}</Link>
            ) : (
              <Link className="btn-d btn-sm" href="/login">{t.nav.login}</Link>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 pb-16">{children}</main>
        <JsonLd data={{
          "@context": "https://schema.org", "@type": "ProfessionalService", name: "Shoshi", alternateName: ["Shoshi Production", "Shoshi Dev"],
          url: SITE_URL, logo: `${SITE_URL}/logo-color.png`, image: `${SITE_URL}/icon-512.png`, telephone: CONTACT.phone, email: CONTACT.email,
          address: { "@type": "PostalAddress", addressLocality: "Erbil", addressRegion: "Kurdistan Region", addressCountry: "IQ" },
          areaServed: ["Kurdistan Region", "Iraq"], availableLanguage: ["ckb", "ar", "en"], priceRange: "$$",
          knowsAbout: ["Video production", "Video editing", "Graphic design", "Web development", "Mobile apps", "Business software"],
        }} />
      </div>
      <footer className="bg-ink py-10 text-sm text-[#cfd6da]">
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
            <Link href="/login">{t.nav.login}</Link>
            <InstallButton className="btn-o btn-sm mt-2" label="Install the Shoshi app" />
          </div>
        </div>
      </footer>
      <a href={shoshiWhatsApp()} className="fixed bottom-5 end-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg" aria-label="WhatsApp">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>
      </a>
    </div>
  );
}
