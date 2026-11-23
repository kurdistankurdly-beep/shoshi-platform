import { NextResponse, type NextRequest } from "next/server";
import { readSession, SESSION_COOKIE, STAFF_ROLES } from "@/lib/session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const s = await readSession(req.cookies.get(SESSION_COOKIE)?.value);
  const login = new URL("/login", req.url);
  login.searchParams.set("next", pathname);

  if (pathname.startsWith("/portal")) {
    if (!s) return NextResponse.redirect(login);
    if (s.role !== "CLIENT") return NextResponse.redirect(new URL("/admin", req.url));
  }
  if (pathname.startsWith("/admin")) {
    if (!s) return NextResponse.redirect(login);
    if (!STAFF_ROLES.includes(s.role)) return NextResponse.redirect(new URL("/portal", req.url));
  }
  if ((pathname.startsWith("/files") || pathname.startsWith("/invoice")) && !s) return NextResponse.redirect(login);
  return NextResponse.next();
}

export const config = { matcher: ["/portal/:path*", "/admin/:path*", "/files/:path*", "/invoice/:path*"] };
