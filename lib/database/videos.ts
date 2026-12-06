import "server-only";
import { getDb } from "./connection";
import { allDocs, createDoc, deleteDoc, findDocs, getDoc, getDocOrNull, updateDoc, type Doc } from "./helpers";
import type { Paginated, PublicVideo, SortMode, VideoStatus, VideoType } from "@/lib/types";

export interface VideoDoc {
  _id: string;
  title: string;
  slug: string;
  description: string;
  creator: string;
  videoPath: string; // relative to storage/uploads, e.g. "videos/v_ab12.mp4"
  thumbnailPath: string | null; // e.g. "thumbnails/v_ab12.webp"
  category: string;
  tags: string[];
  type: VideoType;
  status: VideoStatus;
  featured: boolean;
  views: number;
  duration: number;
  fileSize: number;
  mimeType: string;
  createdAt: string;
  updatedAt: string;
}
export type VideoRecord = Doc<VideoDoc>;

/* ------------------------------------------------------------------ */
/* Snapshot cache                                                      */
/*                                                                     */
/* Mango queries can't combine arbitrary filter + sort + text search   */
/* efficiently, so the (small) metadata docs are loaded once and kept   */
/* in memory. Any write invalidates it; view counts patch it in place. */
/* ------------------------------------------------------------------ */
const g = globalThis as unknown as { __lumeoVideos?: { docs: VideoRecord[] | null; loading: Promise<VideoRecord[]> | null } };
const store = (g.__lumeoVideos ??= { docs: null, loading: null });

async function snapshot(): Promise<VideoRecord[]> {
  if (store.docs) return store.docs;
  if (!store.loading) {
    store.loading = (async () => {
      const db = await getDb("videos");
      const docs = await allDocs<VideoDoc>(db);
      store.docs = docs;
      return docs;
    })().finally(() => {
      store.loading = null;
    });
  }
  return store.loading;
}
const invalidate = () => {
  store.docs = null;
};

/* ------------------------------------------------------------------ */
/* Scoring                                                              */
/* ------------------------------------------------------------------ */
export function trendingScore(v: Pick<VideoDoc, "views" | "createdAt">, now = Date.now()): number {
  const ageDays = Math.max(0, (now - new Date(v.createdAt).getTime()) / 86400000);
  return v.views / Math.pow(ageDays + 2, 1.5);
}

// A video only gets the "Trending" badge once it has real traction.
const TRENDING_BADGE_MIN_VIEWS = 5;

function trendingIds(docs: VideoRecord[]): Set<string> {
  return new Set(
    docs
      .filter((d) => d.status === "published" && d.type === "regular" && d.views >= TRENDING_BADGE_MIN_VIEWS)
      .map((d) => ({ id: d._id, score: trendingScore(d) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.id),
  );
}

export function toPublic(doc: VideoRecord, trending = false): PublicVideo {
  const v = new Date(doc.updatedAt).getTime();
  return {
    id: doc._id,
    title: doc.title,
    description: doc.description,
    creator: doc.creator,
    category: doc.category,
    tags: doc.tags,
    type: doc.type,
    status: doc.status,
    featured: doc.featured,
    views: doc.views,
    duration: doc.duration,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    streamUrl: `/api/videos/${doc._id}/stream`,
    thumbnailUrl: doc.thumbnailPath ? `/api/videos/${doc._id}/thumbnail?v=${v}` : null,
    trending,
  };
}

/* ------------------------------------------------------------------ */
/* Queries                                                              */
/* ------------------------------------------------------------------ */
export interface ListOptions {
  q?: string;
  category?: string;
  type?: VideoType | "all";
  status?: VideoStatus | "all";
  sort?: SortMode | "oldest";
  page?: number;
  pageSize?: number;
  featuredOnly?: boolean;
  excludeId?: string;
  ids?: string[];
  minViews?: number;
  excludeFeatured?: boolean;
}

function matchesQuery(v: VideoDoc, q: string): boolean {
  const hay = `${v.title} ${v.description} ${v.creator} ${v.tags.join(" ")}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

export async function listVideos(opts: ListOptions = {}): Promise<Paginated<PublicVideo>> {
  const { q, category, type = "regular", status = "published", sort = "newest", featuredOnly, excludeId, ids, minViews, excludeFeatured } = opts;
  const pageSize = Math.min(Math.max(opts.pageSize ?? 24, 1), 60);
  const all = await snapshot();
  const trending = trendingIds(all);

  let list = all.filter((v) => {
    if (status !== "all" && v.status !== status) return false;
    if (type !== "all" && v.type !== type) return false;
    if (category && category !== "all" && v.category !== category) return false;
    if (featuredOnly && !v.featured) return false;
    if (excludeFeatured && v.featured) return false;
    if (excludeId && v._id === excludeId) return false;
    if (ids && !ids.includes(v._id)) return false;
    if (minViews && v.views < minViews) return false;
    if (q && !matchesQuery(v, q)) return false;
    return true;
  });

  const now = Date.now();
  const byNewest = (a: VideoDoc, b: VideoDoc) => b.createdAt.localeCompare(a.createdAt);
  if (sort === "popular") list.sort((a, b) => b.views - a.views || byNewest(a, b));
  else if (sort === "trending") list.sort((a, b) => trendingScore(b, now) - trendingScore(a, now) || byNewest(a, b));
  else if (sort === "oldest") list.sort((a, b) => -byNewest(a, b));
  else list.sort(byNewest);

  if (ids) {
    // Preserve the order the caller asked for (used by the history page).
    const order = new Map(ids.map((id, i) => [id, i]));
    list = list.sort((a, b) => (order.get(a._id) ?? 0) - (order.get(b._id) ?? 0));
  }

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(opts.page ?? 1, 1), totalPages);
  const items = list.slice((page - 1) * pageSize, page * pageSize).map((d) => toPublic(d, trending.has(d._id)));
  return { items, total, page, pageSize, totalPages, hasMore: page < totalPages };
}

export async function getVideoRecord(id: string): Promise<VideoRecord | null> {
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) return null;
  const all = await snapshot();
  const hit = all.find((v) => v._id === id);
  if (hit) return hit;
  // Fall back to the database in case another process wrote the document.
  const db = await getDb("videos");
  return getDocOrNull<VideoDoc>(db, id);
}

export async function getPublicVideo(id: string, includeDrafts = false): Promise<PublicVideo | null> {
  const rec = await getVideoRecord(id);
  if (!rec || (!includeDrafts && rec.status !== "published")) return null;
  const trending = trendingIds(await snapshot());
  return toPublic(rec, trending.has(rec._id));
}

export async function getRelatedVideos(video: PublicVideo, limit = 12): Promise<PublicVideo[]> {
  const same = await listVideos({ category: video.category, excludeId: video.id, sort: "popular", pageSize: limit });
  if (same.items.length >= limit) return same.items;
  const more = await listVideos({ excludeId: video.id, sort: "newest", pageSize: limit * 2 });
  const seen = new Set(same.items.map((v) => v.id));
  return [...same.items, ...more.items.filter((v) => !seen.has(v.id))].slice(0, limit);
}

export async function getVideoBySlug(slug: string): Promise<VideoRecord | null> {
  const db = await getDb("videos");
  const [doc] = await findDocs<VideoDoc>(db, { selector: { slug }, limit: 1 });
  return doc ?? null;
}

export async function getStats() {
  const db = await getDb("videos");
  const published = await findDocs<VideoDoc>(db, { selector: { status: "published" }, fields: ["_id", "views", "category"] });
  const drafts = await findDocs<VideoDoc>(db, { selector: { status: "draft" }, fields: ["_id", "views", "category"] });
  const all = [...published, ...drafts];
  return {
    total: all.length,
    published: published.length,
    drafts: drafts.length,
    views: all.reduce((s, d) => s + (d.views || 0), 0),
  };
}

/* ------------------------------------------------------------------ */
/* Mutations                                                            */
/* ------------------------------------------------------------------ */
export async function createVideo(doc: VideoDoc): Promise<VideoRecord> {
  const db = await getDb("videos");
  const created = await createDoc<VideoDoc>(db, doc);
  invalidate();
  return created;
}

export async function updateVideo(id: string, patch: Partial<Omit<VideoDoc, "_id">>): Promise<VideoRecord> {
  const db = await getDb("videos");
  const updated = await updateDoc<VideoDoc>(db, id, () => ({ ...patch, updatedAt: new Date().toISOString() }));
  invalidate();
  return updated;
}

export async function deleteVideoRecord(id: string): Promise<VideoRecord> {
  const db = await getDb("videos");
  const current = await getDoc<VideoDoc>(db, id);
  await deleteDoc(db, id);
  invalidate();
  return current;
}

export async function incrementViews(id: string): Promise<number> {
  const db = await getDb("videos");
  const updated = await updateDoc<VideoDoc>(db, id, (cur) => ({ views: (cur.views || 0) + 1 }));
  // Patch the cached copy so we don't reload every document for each view.
  if (store.docs) {
    const i = store.docs.findIndex((d) => d._id === id);
    if (i >= 0) store.docs[i] = { ...store.docs[i], views: updated.views, _rev: updated._rev };
  }
  return updated.views;
}
