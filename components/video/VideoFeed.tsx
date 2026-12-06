"use client";

import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Paginated, PublicVideo } from "@/lib/types";
import { VideoGrid } from "./VideoGrid";

/** Renders the server-fetched first page and appends further pages from /api/videos on demand. */
export function VideoFeed({ initial, query, showRank = false }: { initial: Paginated<PublicVideo>; query: string; showRank?: boolean }) {
  const [items, setItems] = useState(initial.items);
  const [page, setPage] = useState(initial.page);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const busy = useRef(false);

  async function loadMore() {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`/api/videos?${query}&page=${page + 1}&limit=${initial.pageSize}`);
      if (!res.ok) throw new Error();
      const data: Paginated<PublicVideo> = await res.json();
      setItems((prev) => {
        const seen = new Set(prev.map((v) => v.id));
        return [...prev, ...data.items.filter((v) => !seen.has(v.id))];
      });
      setPage(data.page);
      setHasMore(data.hasMore);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  return (
    <>
      <VideoGrid videos={items} showRank={showRank} />
      {(hasMore || error) && (
        <div className="mt-9 flex flex-col items-center gap-2">
          {error && <p className="text-sm text-destructive">Couldn&apos;t load more videos. Check your connection and try again.</p>}
          <Button variant="secondary" size="lg" onClick={loadMore} disabled={loading} className="min-w-40">
            {loading ? (
              <>
                <Loader2 className="animate-spin" /> Loading
              </>
            ) : (
              "Show more"
            )}
          </Button>
        </div>
      )}
    </>
  );
}
