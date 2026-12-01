import Link from "next/link";
import { getDict, isRtl } from "@/lib/i18n";

const TEXT = {
  en: { title: "This page does not exist.", sub: "The link may be old or typed wrong. These are good places to go next:", home: "Home", contact: "Contact", quote: "Get a quote" },
  ku: { title: "ئەم پەڕەیە بوونی نییە.", sub: "لەوانەیە بەستەرەکە کۆن بێت یان بە هەڵە نووسرابێت. ئەمانە شوێنی باشن بۆ دواتر:", home: "سەرەکی", contact: "پەیوەندی", quote: "داوای نرخ" },
  ar: { title: "هذه الصفحة غير موجودة.", sub: "ربما الرابط قديم أو مكتوب بشكل خاطئ. هذه أماكن جيدة للانتقال إليها:", home: "الرئيسية", contact: "اتصل بنا", quote: "اطلب سعراً" },
};

/** Not found: the logo, a short note in the visitor's language and the three most useful links. */
export default async function NotFound() {
  const { locale } = await getDict();
  const x = TEXT[locale];
  return (
    <div dir={isRtl(locale) ? "rtl" : "ltr"} className="gridbg rails grid min-h-screen place-items-center p-6 text-center">
      <div className="page-in max-w-md">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link href="/" aria-label="Shoshi"><img src="/logo-color.png" alt="Shoshi" className="mx-auto h-14" /></Link>
        <h1 className="num mt-8 text-[clamp(72px,16vw,120px)] font-black leading-none tracking-tight text-teal">404</h1>
        <span className="ph-bar mx-auto mt-4 block h-1.5 w-24 rounded-full" aria-hidden />
        <p className="mt-5 text-xl font-extrabold text-ink">{x.title}</p>
        <p className="mt-2 text-ink-2">{x.sub}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-d">{x.home}</Link>
          <Link href="/contact" className="btn-k">{x.contact}</Link>
          <Link href="/quote" className="btn-o">{x.quote}</Link>
        </div>
      </div>
    </div>
  );
}
