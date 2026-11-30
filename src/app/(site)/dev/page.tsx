import { pageMeta } from "@/lib/og";
import { SidePage } from "@/components/site/SidePage";
export const dynamic = "force-dynamic";
export const metadata = pageMeta("Dev: software, web, apps, hardware", "Websites, apps, business systems and hardware built in Erbil, Kurdistan, from first sketch to launch and support.");
export default function Page() { return <SidePage side="DEV" />; }
