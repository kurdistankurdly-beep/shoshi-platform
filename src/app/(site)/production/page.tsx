import { pageMeta } from "@/lib/og";
import { SidePage } from "@/components/site/SidePage";
export const dynamic = "force-dynamic";
export const metadata = pageMeta("Production: video, montage, design", "Video shooting, montage, motion graphics and graphic design in Erbil. See how a project runs and what you get.");
export default function Page() { return <SidePage side="PRODUCTION" />; }
