import { NextResponse, type NextRequest } from "next/server";
import { readSession, SESSION_COOKIE, STAFF_ROLES } from "@/lib/session";

const LANGS = ["en", "ku", "ar"];

export async function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // Login walls for the portal, the back office, files, invoices and reports.
  const guarded = ["/portal", "/admin", "/files", "/invoice", "/report"].some((p) => pathname.startsWith(p));
  if (guarded) {
    const s = await readSession(req.cookies.get(SESSION_COOKIE)?.value);
    const login = new URL("/login", req.url);
    login.searchParams.set("next", pathname);
    if (!s) return NextResponse.redirect(login);
    if (pathname.startsWith("/portal") && s.role !== "CLIENT") return NextResponse.redirect(new URL("/admin", req.url));
    if ((pathname.startsWith("/admin") || pathname.startsWith("/report")) && !STAFF_ROLES.includes(s.role)) return NextResponse.redirect(new URL("/portal", req.url));
  }

  // "?lang=ku" links (for Google and for sharing) open the page in that language and remember it.
  const headers = new Headers(req.headers);
  headers.set("x-path", pathname);
  const lang = searchParams.get("lang");
  if (lang && LANGS.includes(lang)) headers.set("x-lang", lang);
  const res = NextResponse.next({ request: { headers } });
  if (lang && LANGS.includes(lang) && req.cookies.get("lang")?.value !== lang) res.cookies.set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}

// Everything except Next's own files, the service worker and images.
export const config = { matcher: ["/((?!_next/|api/|sw.js|manifest.webmanifest|.*\\.(?:png|jpg|jpeg|svg|ico|webp|mp4|txt|xml|html)$).*)"] };
