import { json, sameOriginOk } from "@/lib/auth/guard";
import { verifyAdminCredentials } from "@/lib/auth/admin";
import { endSession, getSessionFromRequest, startSession } from "@/lib/auth/session";
import { loginSchema } from "@/lib/utils/validation";
import { clientIp, rateLimit, resetRateLimit } from "@/lib/utils/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getSessionFromRequest(req);
  return json({ authenticated: !!session });
}

export async function POST(req: Request) {
  if (!sameOriginOk(req)) return json({ error: "Blocked." }, 403);
  const key = `login:${clientIp(req)}`;
  const limited = rateLimit(key, 5, 15 * 60 * 1000);
  if (!limited.ok) {
    return json({ error: `Too many attempts. Try again in ${Math.ceil(limited.retryAfter / 60)} minutes.` }, 429, {
      "Retry-After": String(limited.retryAfter),
    });
  }
  const parsed = loginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Enter your username and password." }, 400);

  const ok = await verifyAdminCredentials(parsed.data.username, parsed.data.password);
  if (!ok) return json({ error: "That username or password isn't right." }, 401);

  resetRateLimit(key);
  await startSession(parsed.data.username.trim().toLowerCase());
  return json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!sameOriginOk(req)) return json({ error: "Blocked." }, 403);
  await endSession();
  return json({ ok: true });
}
