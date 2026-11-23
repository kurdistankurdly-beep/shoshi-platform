import { NextResponse } from "next/server";
import { runDaily } from "@/lib/daily";

export const dynamic = "force-dynamic";

/** For hosts that prefer an outside scheduler: GET with "Authorization: Bearer <CRON_SECRET>". Runs at most once a day. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("Not found", { status: 404 });
  return NextResponse.json(await runDaily());
}
