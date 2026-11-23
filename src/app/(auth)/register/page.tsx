import { RegisterForm } from "./RegisterForm";
import { getPortalDict } from "@/lib/portal-i18n";

export const metadata = { title: "Create account" };

export default async function RegisterPage() {
  const { p } = await getPortalDict();
  return <RegisterForm t={p.auth} />;
}
