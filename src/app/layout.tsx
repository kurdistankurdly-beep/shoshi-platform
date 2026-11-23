import type { Metadata, Viewport } from "next";
import { Montserrat, Noto_Sans_Arabic } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800", "900"], variable: "--font-montserrat" });
const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "600", "700", "800"], variable: "--font-arabic" });

const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";
const DESCRIPTION = "Video shooting, montage, graphic design, websites, apps, systems and hardware in Erbil, Kurdistan. One team, two sides.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Shoshi · Production and Dev", template: "%s · Shoshi" },
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "Shoshi", title: "Shoshi · Production and Dev", description: DESCRIPTION, locale: "en_US", alternateLocale: ["ckb_IQ", "ar_IQ"] },
  twitter: { card: "summary_large_image", title: "Shoshi · Production and Dev", description: DESCRIPTION },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  appleWebApp: { capable: true, title: "Shoshi", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#1f2428", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${montserrat.variable} ${arabic.variable}`}>
      <body>
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}`,
          }}
        />
      </body>
    </html>
  );
}
