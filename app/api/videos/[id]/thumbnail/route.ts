import fs from "node:fs";
import { Readable } from "node:stream";
import { getVideoRecord } from "@/lib/database/videos";
import { getSessionFromRequest } from "@/lib/auth/session";
import { resolveStoredPath } from "@/lib/storage/paths";
import { MIME_BY_EXT } from "@/lib/storage/validation";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const video = await getVideoRecord(id);
  if (!video || !video.thumbnailPath) return new Response("Not found", { status: 404 });
  const isPublic = video.status === "published";
  if (!isPublic && !(await getSessionFromRequest(req))) return new Response("Not found", { status: 404 });

  const abs = resolveStoredPath(video.thumbnailPath);
  if (!abs) return new Response("Not found", { status: 404 });
  let stat: fs.Stats;
  try {
    stat = await fs.promises.stat(abs);
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const etag = `W/"${stat.size}-${Math.floor(stat.mtimeMs)}"`;
  const cache = isPublic ? "public, max-age=31536000, immutable" : "private, no-store";
  if (req.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers: { ETag: etag, "Cache-Control": cache } });
  }
  const ext = abs.split(".").pop() || "";
  return new Response(Readable.toWeb(fs.createReadStream(abs)) as ReadableStream, {
    headers: {
      "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream",
      "Content-Length": String(stat.size),
      ETag: etag,
      "Cache-Control": cache,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
