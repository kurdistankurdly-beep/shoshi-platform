import { PageHead } from "@/components/app/Shell";
import { ProfileForms } from "@/components/app/ProfileForms";
import { requireStaff } from "@/lib/auth";
import { getAdminT } from "@/lib/admin-i18n";
import { headers } from "next/headers";
import { Submit } from "@/components/app/Submit";
import { newCalendarLink } from "@/app/actions/admin";
import { CalendarLink } from "./CalendarLink";

export const metadata = { title: "My profile" };

export default async function Profile() {
  const me = await requireStaff();
  const { t } = await getAdminT();
  const h = await headers();
  const base = process.env.SITE_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  return (
    <>
      <PageHead title={t("My profile")} sub={me.showOnSite ? t("You are shown on the website team page.") : t("Your title and bio show on the website if the owner turns it on.")} />
      <ProfileForms
        t={{ details: t("My details"), name: t("Name"), email: t("Email (used to log in)"), phone: t("Phone or WhatsApp"), save: t("Save"), pw: t("Change password"), current: t("Current password"), next: t("New password (8+ characters)"), again: t("New password again"), jobTitle: t("Job title on the website"), bio: t("Short bio on the website") }}
        staff user={{ name: me.name, email: me.email, phone: me.phone, jobTitle: me.jobTitle, bio: me.bio }} />
      <section className="card mt-5 max-w-2xl" id="calendar-link">
        <div className="card-title">{t("My work in my phone calendar")}</div>
        <p className="mb-3 text-sm text-ink-2">{t("Your tasks with a date, shoots and days off show in Google Calendar or the iPhone calendar, and update on their own.")}</p>
        {me.calToken && <CalendarLink url={`${base}/cal/${me.calToken}`} t={{ copy: t("Copy link"), copied: t("Copied"), add: t("Add to my phone") }} />}
        <form action={newCalendarLink} className="mt-3">
          <Submit className={me.calToken ? "btn-ghost btn-sm" : "btn-o btn-sm"}>{me.calToken ? t("Make a new link (the old one stops working)") : t("Make my calendar link")}</Submit>
        </form>
        <p className="mt-2 text-xs text-ink-2">{t("Keep this link private: anyone with it can see your tasks.")}</p>
      </section>
    </>
  );
}
