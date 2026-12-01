import type { Metadata, Viewport } from "next";
import { Montserrat, Noto_Sans_Arabic } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import { getLocale } from "@/lib/i18n";
import { Splash } from "@/components/Splash";
import { Motion } from "@/components/Motion";

const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800", "900"], variable: "--font-montserrat" });
const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "600", "700", "800"], variable: "--font-arabic" });

const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";
const DESCRIPTION = "Video shooting, montage, graphic design, websites, apps, systems and hardware in Erbil, Kurdistan. One team, two sides.";

const BASE_META: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Shoshi · Production and Dev", template: "%s · Shoshi" },
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "Shoshi", title: "Shoshi · Production and Dev", description: DESCRIPTION, locale: "en_US", alternateLocale: ["ckb_IQ", "ar_IQ"] },
  twitter: { card: "summary_large_image", title: "Shoshi · Production and Dev", description: DESCRIPTION },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  appleWebApp: { capable: true, title: "Shoshi", statusBarStyle: "default" },
};

/** Each public page says which address shows it in English, Kurdish and Arabic, so Google can offer the right one. */
export async function generateMetadata(): Promise<Metadata> {
  const path = (await headers()).get("x-path") ?? "/";
  const site = !/^\/(admin|portal|report|invoice|files|login|register)/.test(path);
  if (!site) return BASE_META;
  const url = (l?: string) => `${path}${l ? `?lang=${l}` : ""}`;
  return { ...BASE_META, alternates: { canonical: url(), languages: { en: url("en"), ckb: url("ku"), ar: url("ar"), "x-default": url() } as Record<string, string> } };
}

export const viewport: Viewport = { themeColor: "#1f2428", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html data-scroll-behavior="smooth" lang={locale === "ku" ? "ckb" : locale} className={`${montserrat.variable} ${arabic.variable}`} suppressHydrationWarning>
      <body>
        <Splash tagline="PRODUCTION · DEV" />
        {children}
        <Motion />
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}`,
          }}
        />
      </body>
    </html>
  );
}
