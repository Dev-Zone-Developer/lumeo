import { json, sameOriginOk } from "@/lib/auth/guard";
import { getVideoRecord, incrementViews } from "@/lib/database/videos";
import { recordView } from "@/lib/database/analytics";
import { clientIp, rateLimit } from "@/lib/utils/rate-limit";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** Counts one view. The same visitor can only add one view per video every 30 minutes. */
export async function POST(req: Request, { params }: Ctx) {
  if (!sameOriginOk(req)) return json({ error: "Blocked." }, 403);
  const { id } = await params;
  const video = await getVideoRecord(id);
  if (!video || video.status !== "published") return json({ error: "Not found." }, 404);

  const limited = rateLimit(`view:${clientIp(req)}:${id}`, 1, 30 * 60 * 1000);
  if (!limited.ok) return json({ counted: false, views: video.views });

  const views = await incrementViews(id);
  await recordView().catch(() => undefined);
  return json({ counted: true, views });
}
