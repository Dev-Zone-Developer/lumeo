import "server-only";
import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "@/lib/config";
import { isValidCategory } from "@/lib/database/categories";
import { createVideo, deleteVideoRecord, getVideoRecord, toPublic, updateVideo, type VideoDoc } from "@/lib/database/videos";
import { deleteStoredFile, deleteTempFiles, cleanupTemp } from "@/lib/storage/delete";
import { inspectTemp, moveToStorage, parseMultipartToTemp, UploadError } from "@/lib/storage/upload";
import { detectImage } from "@/lib/storage/validation";
import { slugify } from "@/lib/utils/format";
import { videoMetaSchema, videoPatchSchema, type VideoPatchInput } from "@/lib/utils/validation";
import type { PublicVideo } from "@/lib/types";

const firstIssue = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? "Invalid input";

export async function createVideoFromRequest(req: Request): Promise<PublicVideo> {
  void cleanupTemp();
  const parsed = await parseMultipartToTemp(req);
  const temps = [parsed.video?.tempPath, parsed.thumbnail?.tempPath].filter(Boolean) as string[];
  const stored: string[] = [];

  try {
    const meta = videoMetaSchema.safeParse(parsed.fields);
    if (!meta.success) throw new UploadError(422, firstIssue(meta.error));
    if (!parsed.video) throw new UploadError(422, "Choose a video file to upload.");
    if (!(await isValidCategory(meta.data.category))) throw new UploadError(422, "Choose a valid category.");

    const videoType = await inspectTemp(parsed.video, "video");
    const thumbType = parsed.thumbnail ? await inspectTemp(parsed.thumbnail, "image") : null;

    const id = `v_${randomBytes(8).toString("hex")}`;
    const videoPath = await moveToStorage(parsed.video, "videos", id, videoType.ext);
    stored.push(videoPath);
    let thumbnailPath: string | null = null;
    if (parsed.thumbnail && thumbType) {
      thumbnailPath = await moveToStorage(parsed.thumbnail, "thumbnails", id, thumbType.ext);
      stored.push(thumbnailPath);
    }

    const now = new Date().toISOString();
    const doc: VideoDoc = {
      _id: id,
      title: meta.data.title,
      slug: `${slugify(meta.data.title)}-${id.slice(2, 8)}`,
      description: meta.data.description,
      creator: meta.data.creator || config.defaultCreator,
      videoPath,
      thumbnailPath,
      category: meta.data.category,
      tags: meta.data.tags,
      type: meta.data.type,
      status: meta.data.status,
      featured: meta.data.featured,
      views: 0,
      duration: Math.round(meta.data.duration),
      fileSize: parsed.video.size,
      mimeType: videoType.mime,
      createdAt: now,
      updatedAt: now,
    };
    const created = await createVideo(doc);
    return toPublic(created);
  } catch (err) {
    await deleteTempFiles(temps);
    await Promise.all(stored.map((p) => deleteStoredFile(p)));
    throw err;
  }
}

export async function updateVideoMetadata(
  id: string,
  rawPatch: Record<string, unknown>,
  thumbnail: { bytes: Buffer } | null,
  removeThumbnail: boolean,
): Promise<PublicVideo> {
  const current = await getVideoRecord(id);
  if (!current) throw new UploadError(404, "Video not found.");

  const parsed = videoPatchSchema.safeParse(rawPatch);
  if (!parsed.success) throw new UploadError(422, firstIssue(parsed.error));
  const patch: VideoPatchInput = parsed.data;
  if (patch.category && !(await isValidCategory(patch.category))) throw new UploadError(422, "Choose a valid category.");

  const changes: Partial<VideoDoc> = {};
  for (const [k, v] of Object.entries(patch)) if (v !== undefined) (changes as Record<string, unknown>)[k] = v;
  if (patch.creator === "") changes.creator = config.defaultCreator;
  if (patch.title) changes.slug = `${slugify(patch.title)}-${id.slice(2, 8)}`;

  let newThumb: string | null = null;
  if (thumbnail) {
    const type = detectImage(thumbnail.bytes.subarray(0, 32));
    if (!type) throw new UploadError(415, "That file doesn't look like a valid JPG, PNG or WebP image.");
    newThumb = `thumbnails/${id}-${randomBytes(3).toString("hex")}.${type.ext}`;
    await fs.writeFile(path.join(/*turbopackIgnore: true*/ config.uploadsDir, newThumb), new Uint8Array(thumbnail.bytes));
    changes.thumbnailPath = newThumb;
  } else if (removeThumbnail) {
    changes.thumbnailPath = null;
  }

  try {
    const updated = await updateVideo(id, changes);
    if ((newThumb || removeThumbnail) && current.thumbnailPath) await deleteStoredFile(current.thumbnailPath);
    return toPublic(updated);
  } catch (e) {
    if (newThumb) await deleteStoredFile(newThumb);
    throw e;
  }
}

/** Removes the PouchDB document first, then the files on disk. */
export async function removeVideo(id: string): Promise<void> {
  const removed = await deleteVideoRecord(id);
  await deleteStoredFile(removed.videoPath);
  await deleteStoredFile(removed.thumbnailPath);
}
