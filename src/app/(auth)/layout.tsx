import { Logo } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="gridbg rails flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo h={64} /></div>
        <div className="rounded-3xl border-[3px] border-teal bg-white p-7 shadow-[8px_8px_0_var(--color-yellow)]">{children}</div>
      </div>
    </div>
  );
}
