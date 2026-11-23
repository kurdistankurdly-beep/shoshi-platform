import Image from "next/image";
import Link from "next/link";

export function Logo({ white = false, h = 44, href = "/" }: { white?: boolean; h?: number; href?: string }) {
  return (
    <Link href={href} aria-label="Shoshi home" className="inline-block shrink-0">
      <Image src={white ? "/logo-white.png" : "/logo-color.png"} alt="Shoshi" width={Math.round(h * 1.32)} height={h} style={{ height: h, width: "auto" }} priority />
    </Link>
  );
}
