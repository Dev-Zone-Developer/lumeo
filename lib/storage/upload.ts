import "server-only";
import Busboy from "busboy";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import { config } from "@/lib/config";
import { deleteTempFiles } from "./delete";
import { detectImage, detectVideo, IMAGE_EXTENSIONS, readHead, VIDEO_EXTENSIONS, type DetectedFile } from "./validation";

export class UploadError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "UploadError";
  }
}

export interface TempFile {
  tempPath: string;
  size: number;
  originalName: string;
}
export interface ParsedUpload {
  fields: Record<string, string>;
  video?: TempFile;
  thumbnail?: TempFile;
}

/**
 * Streams a multipart/form-data request body straight to disk (storage/uploads/temp).
 * Nothing is buffered in memory, so multi-gigabyte videos are fine.
 * Temp files are removed automatically on any failure.
 */
export async function parseMultipartToTemp(req: Request): Promise<ParsedUpload> {
  const contentType = req.headers.get("content-type") || "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data") || !req.body) {
    throw new UploadError(400, "Expected a multipart/form-data upload.");
  }

  const declared = Number(req.headers.get("content-length") || 0);
  if (declared && declared > config.maxVideoBytes + config.maxThumbnailBytes + 1024 * 1024) {
    throw new UploadError(413, `File is too large. Maximum video size is ${Math.round(config.maxVideoBytes / 1048576)} MB.`);
  }

  await fsp.mkdir(config.tempDir, { recursive: true });
  await fsp.mkdir(config.videosDir, { recursive: true });
  await fsp.mkdir(config.thumbnailsDir, { recursive: true });

  const fields: Record<string, string> = {};
  const result: ParsedUpload = { fields };
  const temps: string[] = [];
  const writes: Promise<void>[] = [];
  let failure: UploadError | null = null;

  const source = Readable.fromWeb(req.body as never);
  const bb = Busboy({
    headers: { "content-type": contentType },
    limits: { fileSize: config.maxVideoBytes, files: 2, fields: 30, fieldSize: 20_000, parts: 40 },
  });

  const fail = (e: UploadError) => {
    if (!failure) failure = e;
    source.unpipe(bb);
    source.destroy();
  };

  try {
    await new Promise<void>((resolve, reject) => {
      bb.on("field", (name, value, info) => {
        if (info.valueTruncated) return fail(new UploadError(400, `Field "${name}" is too long.`));
        fields[name] = value;
      });

      bb.on("file", (name, stream, info) => {
        if (name !== "video" && name !== "thumbnail") {
          stream.resume();
          return;
        }
        const isVideo = name === "video";
        const ext = path.extname(info.filename || "").slice(1).toLowerCase();
        const allowed: readonly string[] = isVideo ? VIDEO_EXTENSIONS : IMAGE_EXTENSIONS;
        if (!ext || !allowed.includes(ext)) {
          stream.resume();
          return fail(
            new UploadError(415, isVideo ? "Unsupported video format. Use MP4, WebM or MOV." : "Unsupported image format. Use JPG, PNG or WebP."),
          );
        }
        const limit = isVideo ? config.maxVideoBytes : config.maxThumbnailBytes;
        const tempPath = path.join(config.tempDir, `${randomUUID()}.part`);
        temps.push(tempPath);
        const ws = fs.createWriteStream(tempPath);
        let size = 0;

        stream.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > limit) {
            const mb = Math.round(limit / 1048576);
            stream.unpipe(ws);
            ws.destroy();
            stream.resume();
            fail(new UploadError(413, `${isVideo ? "Video" : "Thumbnail"} is too large. Maximum size is ${mb} MB.`));
          }
        });
        stream.on("limit", () => fail(new UploadError(413, "File is too large.")));

        writes.push(
          new Promise<void>((res, rej) => {
            ws.on("finish", res);
            ws.on("error", rej);
            stream.on("error", rej);
          }).then(() => {
            result[isVideo ? "video" : "thumbnail"] = { tempPath, size, originalName: info.filename || "" };
          }),
        );
        stream.pipe(ws);
      });

      bb.on("error", reject);
      bb.on("close", resolve);
      source.on("error", (err) => (failure ? resolve() : reject(err)));
      source.on("close", () => (failure ? resolve() : undefined));
      source.pipe(bb);
    });

    if (failure) throw failure;
    await Promise.all(writes);
    if (failure) throw failure;
    return result;
  } catch (err) {
    await Promise.allSettled(writes);
    await deleteTempFiles(temps);
    if (err instanceof UploadError) throw err;
    console.error("[upload] parse failed:", err);
    throw new UploadError(400, "The upload was interrupted or malformed.");
  }
}

/** Verifies the real file type from its header bytes. */
export async function inspectTemp(file: TempFile, kind: "video" | "image"): Promise<DetectedFile> {
  const head = await readHead(file.tempPath, 32);
  const detected = kind === "video" ? detectVideo(head) : detectImage(head);
  if (!detected) {
    throw new UploadError(
      415,
      kind === "video"
        ? "That file doesn't look like a valid MP4, WebM or MOV video."
        : "That file doesn't look like a valid JPG, PNG or WebP image.",
    );
  }
  return detected;
}

/** Moves a validated temp file into its final folder and returns the stored (relative) path. */
export async function moveToStorage(file: TempFile, folder: "videos" | "thumbnails", id: string, ext: string): Promise<string> {
  const rel = `${folder}/${id}.${ext}`;
  const dest = path.join(config.uploadsDir, rel);
  try {
    await fsp.rename(file.tempPath, dest);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EXDEV") throw e;
    await fsp.copyFile(file.tempPath, dest);
    await fsp.unlink(file.tempPath);
  }
  return rel;
}
