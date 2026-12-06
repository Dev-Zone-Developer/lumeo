import { json, sameOriginOk } from "@/lib/auth/guard";
import { createFeedback } from "@/lib/database/feedback";
import { feedbackSchema } from "@/lib/utils/validation";
import { clientIp, rateLimit } from "@/lib/utils/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!sameOriginOk(req)) return json({ error: "Blocked." }, 403);
  const limited = rateLimit(`feedback:${clientIp(req)}`, 5, 10 * 60 * 1000);
  if (!limited.ok) {
    return json({ error: "You've sent several messages recently. Please try again in a few minutes." }, 429, {
      "Retry-After": String(limited.retryAfter),
    });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 422);
  if (parsed.data.website) return json({ ok: true }); // honeypot: pretend success

  const { name, email, category, message } = parsed.data;
  await createFeedback({ name, email, category, message });
  return json({ ok: true }, 201);
}
