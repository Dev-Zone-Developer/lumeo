import { NextRequest } from "next/server";
import { listVideos } from "@/lib/database/videos";
import { json } from "@/lib/auth/guard";
import type { SortMode } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const sort = sp.get("sort");
  const type = sp.get("type");
  const ids = sp.get("ids")?.split(",").map((s) => s.trim()).filter((s) => /^[A-Za-z0-9_-]{4,64}$/.test(s)).slice(0, 60);

  const result = await listVideos({
    q: sp.get("q")?.slice(0, 100) || undefined,
    category: sp.get("category") || undefined,
    type: type === "short" || type === "all" ? type : "regular",
    sort: (["newest", "popular", "trending"].includes(sort ?? "") ? sort : "newest") as SortMode,
    page: Number(sp.get("page")) || 1,
    pageSize: Number(sp.get("limit")) || 24,
    ids,
    minViews: Number(sp.get("minViews")) || undefined,
    excludeFeatured: sp.get("excludeFeatured") === "1",
  });
  return json(result);
}
