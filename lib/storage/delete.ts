import "server-only";
import fs from "node:fs/promises";
import { config } from "@/lib/config";
import { resolveStoredPath } from "./paths";

export async function deleteStoredFile(relative: string | null | undefined): Promise<void> {
  if (!relative) return;
  const abs = resolveStoredPath(relative);
  if (!abs) return;
  try {
    await fs.unlink(abs);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
}

export async function deleteTempFiles(paths: string[]): Promise<void> {
  await Promise.all(paths.map((p) => fs.unlink(p).catch(() => undefined)));
}

/** Removes leftover partial uploads older than `maxAgeMs` (default one hour). */
export async function cleanupTemp(maxAgeMs = 60 * 60 * 1000): Promise<void> {
  try {
    const now = Date.now();
    for (const name of await fs.readdir(config.tempDir)) {
      if (name.startsWith(".")) continue;
      const p = `${config.tempDir}/${name}`;
      const st = await fs.stat(p).catch(() => null);
      if (st && now - st.mtimeMs > maxAgeMs) await fs.unlink(p).catch(() => undefined);
    }
  } catch {
    /* temp dir may not exist yet */
  }
}
