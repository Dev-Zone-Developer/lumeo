import "server-only";

interface Bucket {
  hits: number[];
}
const g = globalThis as unknown as { __lumeoRate?: Map<string, Bucket> };
const buckets: Map<string, Bucket> = (g.__lumeoRate ??= new Map<string, Bucket>());

/**
 * Sliding-window limiter held in process memory. This is enough for a single-process VPS
 * deployment (which PouchDB/LevelDB requires anyway).
 */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket: Bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= limit) {
    buckets.set(key, bucket);
    return { ok: false as const, retryAfter: Math.ceil((windowMs - (now - bucket.hits[0])) / 1000) };
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.hits.every((t) => now - t >= windowMs)) buckets.delete(k);
  }
  return { ok: true as const, retryAfter: 0 };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}

export function clientIp(req: Request): string {
  // Behind Nginx, X-Forwarded-For is set by the proxy. See deploy/nginx.conf.
  const xff = req.headers.get("x-forwarded-for");
  return (xff?.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim();
}
