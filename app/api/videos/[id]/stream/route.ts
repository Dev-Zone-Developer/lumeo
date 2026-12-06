import fs from "node:fs";
import { Readable } from "node:stream";
import { getVideoRecord } from "@/lib/database/videos";
import { getSessionFromRequest } from "@/lib/auth/session";
import { resolveStoredPath } from "@/lib/storage/paths";
import { MIME_BY_EXT } from "@/lib/storage/validation";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

const notFound = () => new Response("Not found", { status: 404 });

export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const video = await getVideoRecord(id);
  if (!video) return notFound();
  const isPublic = video.status === "published";
  if (!isPublic && !(await getSessionFromRequest(req))) return notFound();

  // The path comes from the database, never from the request, and is re-validated here.
  const abs = resolveStoredPath(video.videoPath);
  if (!abs) return notFound();
  let stat: fs.Stats;
  try {
    stat = await fs.promises.stat(abs);
  } catch {
    return notFound();
  }

  const size = stat.size;
  const ext = abs.split(".").pop() || "";
  const headers = new Headers({
    "Content-Type": video.mimeType || MIME_BY_EXT[ext] || "application/octet-stream",
    "Accept-Ranges": "bytes",
    "Last-Modified": stat.mtime.toUTCString(),
    "Cache-Control": isPublic ? "public, max-age=3600" : "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });

  const range = req.headers.get("range");
  let start = 0;
  let end = size - 1;
  let status = 200;

  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    const invalid = () =>
      new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}`, "Accept-Ranges": "bytes" } });
    if (!m || (m[1] === "" && m[2] === "")) return invalid();
    if (m[1] === "") {
      const suffix = Number(m[2]);
      if (suffix === 0) return invalid();
      start = Math.max(size - suffix, 0);
    } else {
      start = Number(m[1]);
      end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
    }
    if (start >= size || start > end) return invalid();
    status = 206;
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  }

  headers.set("Content-Length", String(end - start + 1));
  if (size === 0) return new Response(null, { status: 200, headers });

  const stream = fs.createReadStream(abs, { start, end });
  req.signal.addEventListener("abort", () => stream.destroy(), { once: true });
  return new Response(Readable.toWeb(stream) as ReadableStream, { status, headers });
}
