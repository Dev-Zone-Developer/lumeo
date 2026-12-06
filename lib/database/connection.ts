import "server-only";
import fs from "node:fs";
import path from "node:path";
import PouchDB from "pouchdb-node";
import PouchFind from "pouchdb-find";
import { config } from "@/lib/config";
import { DEFAULT_CATEGORIES } from "@/lib/types";

export type DbName = "videos" | "categories" | "feedback" | "analytics";

interface Registry {
  pluginAdded: boolean;
  ready: Map<DbName, Promise<PouchDB.Database>>;
}

// Keep one connection per database for the lifetime of the Node process.
// globalThis survives Next.js dev-mode hot reloads, so LevelDB is never opened twice.
const g = globalThis as unknown as { __lumeoPouch?: Registry };
const registry: Registry = (g.__lumeoPouch ??= { pluginAdded: false, ready: new Map() });

const INDEXES: Record<DbName, { name: string; fields: string[] }[]> = {
  videos: [
    { name: "idx-status-created", fields: ["status", "createdAt"] },
    { name: "idx-slug", fields: ["slug"] },
    { name: "idx-category-status", fields: ["category", "status"] },
    { name: "idx-type-status", fields: ["type", "status"] },
  ],
  categories: [{ name: "idx-order", fields: ["order"] }],
  feedback: [{ name: "idx-created", fields: ["createdAt"] }],
  analytics: [],
};

async function init(name: DbName): Promise<PouchDB.Database> {
  if (!registry.pluginAdded) {
    PouchDB.plugin(PouchFind);
    registry.pluginAdded = true;
  }
  const dir = path.join(config.databaseDir, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(config.videosDir, { recursive: true });
  fs.mkdirSync(config.thumbnailsDir, { recursive: true });
  fs.mkdirSync(config.tempDir, { recursive: true });

  // auto_compaction drops old revisions so frequent view-count updates don't bloat the store.
  const db = new PouchDB(dir, { auto_compaction: true });

  for (const idx of INDEXES[name]) {
    await db.createIndex({ index: { fields: idx.fields, name: idx.name, ddoc: idx.name } });
  }

  if (name === "categories") {
    for (const c of DEFAULT_CATEGORIES) {
      try {
        await db.get(c.slug);
      } catch (e) {
        if ((e as { status?: number }).status === 404) {
          await db.put({ _id: c.slug, slug: c.slug, name: c.name, order: c.order });
        } else throw e;
      }
    }
  }
  return db;
}

export function getDb(name: DbName): Promise<PouchDB.Database> {
  let p = registry.ready.get(name);
  if (!p) {
    p = init(name).catch((err) => {
      registry.ready.delete(name); // allow retry after a failure
      throw err;
    });
    registry.ready.set(name, p);
  }
  return p;
}
