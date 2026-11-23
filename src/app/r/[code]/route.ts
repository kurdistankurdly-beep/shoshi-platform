import { NextResponse } from "next/server";

/** Short invite link a client shares (shoshi.iq/r/AB12CD): remembers who sent the visitor, then opens the quote page. */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const res = NextResponse.redirect(new URL("/quote", req.url));
  if (/^[A-Za-z0-9]{6}$/.test(code)) {
    res.cookies.set("ref", code.toUpperCase(), { maxAge: 60 * 60 * 24 * 60, httpOnly: true, sameSite: "lax", path: "/" });
  }
  return res;
}
