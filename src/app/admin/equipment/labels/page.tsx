import QRCode from "qrcode";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getAdminT } from "@/lib/admin-i18n";
import { PrintButton } from "@/app/invoice/[id]/PrintButton";

export const metadata = { title: "QR labels" };
const SITE_URL = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** A sheet of QR stickers, one per item. Scanning one with a phone opens that item to check it out or back in. */
export default async function Labels() {
  await requireAdmin();
  const { t, dir } = await getAdminT();
  const items = await db.equipment.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] });
  const codes = await Promise.all(items.map((e) => QRCode.toString(`${SITE_URL}/admin/equipment/${e.id}`, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1f2428", light: "#ffffff" } })));
  return (
    <div dir={dir}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <p className="text-sm text-ink-2">{t("Print on sticker paper and put one on each item. Scan with the phone camera to check it out or back in.")}</p>
        <PrintButton label={t("Print")} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 print:grid-cols-3 print:gap-2" id="labels">
        {items.map((e, i) => (
          <div key={e.id} className="flex items-center gap-3 rounded-xl border-2 border-dashed border-line bg-white p-3 break-inside-avoid">
            <div className="h-24 w-24 shrink-0" dangerouslySetInnerHTML={{ __html: codes[i] }} />
            <div className="min-w-0 text-sm">
              <b className="block leading-tight">{e.name}</b>
              {e.serial && <span className="block text-xs text-ink-2" dir="ltr">{e.serial}</span>}
              <span className="mt-1 block text-[10px] font-black tracking-widest text-orange">SHOSHI</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
