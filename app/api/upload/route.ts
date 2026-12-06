import { guardAdmin, json } from "@/lib/auth/guard";
import { createVideoFromRequest } from "@/lib/services/videoAdmin";
import { UploadError } from "@/lib/storage/upload";

export const dynamic = "force-dynamic";
export const maxDuration = 3600;

// NOTE: this route is intentionally NOT covered by proxy.ts, because the proxy layer
// buffers request bodies. Authentication is enforced here instead.
export async function POST(req: Request) {
  const denied = await guardAdmin(req);
  if (denied) return denied;
  try {
    const video = await createVideoFromRequest(req);
    return json({ ok: true, video }, 201);
  } catch (e) {
    if (e instanceof UploadError) return json({ error: e.message }, e.status);
    console.error("[api/upload]", e);
    return json({ error: "Upload failed. Please try again." }, 500);
  }
}
