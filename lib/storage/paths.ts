import "server-only";
import path from "node:path";
import { config } from "@/lib/config";

// Stored paths are always "<folder>/<generated-id>.<ext>". Anything else is rejected.
const STORED_PATH = /^(videos|thumbnails)\/[A-Za-z0-9_-]{4,64}\.[a-z0-9]{2,5}$/;

/** Converts a path stored in PouchDB into an absolute path, guaranteed to be inside storage/uploads. */
export function resolveStoredPath(relative: string): string | null {
  if (!STORED_PATH.test(relative)) return null;
  const abs = path.resolve(config.uploadsDir, relative);
  if (!abs.startsWith(config.uploadsDir + path.sep)) return null;
  return abs;
}
