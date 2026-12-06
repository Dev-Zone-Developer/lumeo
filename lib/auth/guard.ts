import "server-only";
import { NextResponse } from "next/server";
import { getSessionFromRequest } from "./session";

export function json(data: unknown, status = 200, headers?: HeadersInit) {
  return NextResponse.json(data, { status, headers });
}

/**
 * CSRF defence for cookie-authenticated, state-changing requests.
 * Browsers always attach Origin (or Sec-Fetch-Site) to cross-site requests, so a mismatch is rejected.
 * The session cookie is also SameSite=Lax.
 */
export function sameOriginOk(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (origin) {
    const hosts = [req.headers.get("x-forwarded-host"), req.headers.get("host")].filter(Boolean);
    try {
      return hosts.includes(new URL(origin).host);
    } catch {
      return false;
    }
  }
  const site = req.headers.get("sec-fetch-site");
  return !site || site === "same-origin" || site === "none";
}

/** Returns an error Response if the request is not an authenticated, same-origin admin request. */
export async function guardAdmin(req: Request, { mutating = true }: { mutating?: boolean } = {}) {
  if (mutating && !sameOriginOk(req)) return json({ error: "Cross-site request blocked." }, 403);
  const session = await getSessionFromRequest(req);
  if (!session) return json({ error: "Please sign in again." }, 401);
  return null;
}
