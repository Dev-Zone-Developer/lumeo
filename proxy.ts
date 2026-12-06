import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/token";

// Fast first line of defence for admin pages. Every admin page and API route
// re-validates the session itself, so this is never the only check.
// /api/upload is deliberately excluded: the proxy layer buffers request bodies.
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") {
    const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
    return session ? NextResponse.redirect(new URL("/admin", req.url)) : NextResponse.next();
  }
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    const url = new URL("/admin/login", req.url);
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
