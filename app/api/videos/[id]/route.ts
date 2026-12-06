import { guardAdmin, json } from "@/lib/auth/guard";
import { getPublicVideo } from "@/lib/database/videos";
import { NotFoundError } from "@/lib/database/helpers";
import { getSessionFromRequest } from "@/lib/auth/session";
import { removeVideo, updateVideoMetadata } from "@/lib/services/videoAdmin";
import { UploadError } from "@/lib/storage/upload";
import { config } from "@/lib/config";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

function errorResponse(e: unknown) {
  if (e instanceof UploadError) return json({ error: e.message }, e.status);
  if (e instanceof NotFoundError) return json({ error: "Video not found." }, 404);
  console.error("[api/videos/:id]", e);
  return json({ error: "Something went wrong. Please try again." }, 500);
}

export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const isAdmin = !!(await getSessionFromRequest(req));
  const video = await getPublicVideo(id, isAdmin);
  return video ? json(video) : json({ error: "Video not found." }, 404);
}

export async function PATCH(req: Request, { params }: Ctx) {
  const denied = await guardAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  try {
    const ct = req.headers.get("content-type") || "";
    let body: Record<string, unknown> = {};
    let thumb: { bytes: Buffer } | null = null;
    let removeThumb = false;

    if (ct.includes("multipart/form-data")) {
      const declared = Number(req.headers.get("content-length") || 0);
      if (declared > config.maxThumbnailBytes + 1024 * 1024) throw new UploadError(413, "Thumbnail is too large.");
      const fd = await req.formData();
      for (const [k, v] of fd.entries()) if (typeof v === "string") body[k] = v;
      const t = fd.get("thumbnail");
      if (t instanceof File && t.size > 0) {
        if (t.size > config.maxThumbnailBytes) throw new UploadError(413, `Thumbnail is too large. Maximum size is ${Math.round(config.maxThumbnailBytes / 1048576)} MB.`);
        thumb = { bytes: Buffer.from(await t.arrayBuffer()) };
      }
      removeThumb = body.removeThumbnail === "true";
      delete body.removeThumbnail;
    } else {
      body = (await req.json()) as Record<string, unknown>;
    }
    return json(await updateVideoMetadata(id, body, thumb, removeThumb));
  } catch (e) {
    return errorResponse(e);
  }
}

export async function DELETE(req: Request, { params }: Ctx) {
  const denied = await guardAdmin(req);
  if (denied) return denied;
  const { id } = await params;
  try {
    await removeVideo(id);
    return json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
