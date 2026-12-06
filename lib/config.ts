import "server-only";
import path from "node:path";

function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

const storageDir = path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_DIR || path.join(process.cwd(), "storage"));

export const config = {
  storageDir,
  databaseDir: path.join(storageDir, "database"),
  uploadsDir: path.join(storageDir, "uploads"),
  videosDir: path.join(storageDir, "uploads", "videos"),
  thumbnailsDir: path.join(storageDir, "uploads", "thumbnails"),
  tempDir: path.join(storageDir, "uploads", "temp"),
  maxVideoBytes: Math.floor(num(process.env.MAX_VIDEO_UPLOAD_MB, 2048) * 1024 * 1024),
  maxThumbnailBytes: Math.floor(num(process.env.MAX_THUMBNAIL_UPLOAD_MB, 5) * 1024 * 1024),
  defaultCreator: process.env.DEFAULT_CREATOR_NAME || "Lumeo Studio",
  isProduction: process.env.NODE_ENV === "production",
  cookieSecure: process.env.COOKIE_SECURE
    ? process.env.COOKIE_SECURE === "true"
    : process.env.NODE_ENV === "production",
  sessionHours: num(process.env.SESSION_HOURS, 12),
} as const;
