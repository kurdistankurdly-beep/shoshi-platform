import { LoginForm } from "./LoginForm";
import { getPortalDict } from "@/lib/portal-i18n";
import { shoshiWhatsApp } from "@/lib/contact";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const { p } = await getPortalDict();
  return (
    <>
      <LoginForm next={next} t={p.auth} help={shoshiWhatsApp(p.auth.forgotMsg)} />
      {process.env.NODE_ENV !== "production" || process.env.SHOW_DEMO_LOGINS === "1" ? (
        <div className="mt-6 rounded-xl bg-panel p-3 text-xs text-ink-2" dir="ltr">
          <b className="text-ink">Demo accounts</b> (password <code>shoshi123</code>): owner@shoshi.local, manager@shoshi.local, aram@shoshi.local (videographer),
          shilan@shoshi.local (editor), rebaz@shoshi.local (designer), karwan@shoshi.local (developer), lana@client.local (client)
        </div>
      ) : null}
    </>
  );
}
