import { Logo } from "@/components/Logo";
import { LangSwitch } from "@/components/LangSwitch";
import { getPortalDict } from "@/lib/portal-i18n";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { locale, dir } = await getPortalDict();
  return (
    <div dir={dir} className="gridbg rails flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between"><Logo h={56} /><LangSwitch current={locale} /></div>
        <div className="rounded-3xl border-[3px] border-teal bg-white p-7 shadow-[8px_8px_0_var(--color-yellow)]">{children}</div>
      </div>
    </div>
  );
}
