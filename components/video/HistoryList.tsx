"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { History as HistoryIcon, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { clearHistory, removeFromHistory, removeManyFromHistory, useHistory } from "@/lib/client/history";
import type { Paginated, PublicVideo } from "@/lib/types";
import { viewsLabel, timeAgo } from "@/lib/utils/format";
import { VideoThumbnail } from "./VideoThumbnail";

const subscribeNoop = () => () => {};

export function HistoryList() {
  const history = useHistory();
  const [fresh, setFresh] = useState<Map<string, PublicVideo> | null>(null);
  const [confirm, setConfirm] = useState(false);
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);

  // Refresh titles/views from the server and drop videos that were deleted or unpublished.
  const idKey = useMemo(() => history.slice(0, 60).map((h) => h.id).join(","), [history]);
  useEffect(() => {
    if (!idKey) return;
    const ctrl = new AbortController();
    fetch(`/api/videos?type=all&limit=60&ids=${idKey}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Paginated<PublicVideo>) => {
        const map = new Map(d.items.map((v) => [v.id, v]));
        setFresh(map);
        const gone = idKey.split(",").filter((id) => !map.has(id));
        if (gone.length) removeManyFromHistory(gone);
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [idKey]);

  if (!mounted) {
    return (
      <div className="space-y-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <EmptyState
        icon={HistoryIcon}
        title="No watch history yet"
        description="Videos you watch show up here. History is stored only in this browser."
        action={<Button asChild variant="secondary"><Link href="/">Browse videos</Link></Button>}
      />
    );
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button variant="outline" size="sm" onClick={() => setConfirm(true)}>
          <Trash2 /> Clear all history
        </Button>
      </div>
      <ul className="space-y-3">
        {history.map((h) => {
          const live = fresh?.get(h.id);
          const v = live ?? { ...h, views: undefined };
          return (
            <li key={h.id} className="group relative flex gap-3 rounded-2xl p-2 hover:bg-muted/60 sm:gap-4">
              <Link href={`/watch/${h.id}`} className="flex min-w-0 flex-1 gap-3 sm:gap-4">
                <VideoThumbnail video={{ thumbnailUrl: v.thumbnailUrl, duration: v.duration }} className="w-36 shrink-0 rounded-xl sm:w-56" />
                <div className="min-w-0 py-0.5">
                  <h2 className="line-clamp-2 font-medium leading-snug">{v.title}</h2>
                  <p className="mt-1 truncate text-sm text-muted-foreground">{v.creator}</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">
                    {live ? `${viewsLabel(live.views)}. ` : ""}Watched <span suppressHydrationWarning>{timeAgo(new Date(h.watchedAt).toISOString())}</span>
                  </p>
                </div>
              </Link>
              <Button
                variant="ghost"
                size="icon-sm"
                className="shrink-0 self-start text-muted-foreground hover:text-foreground"
                onClick={() => removeFromHistory(h.id)}
                aria-label={`Remove “${h.title}” from history`}
              >
                <X />
              </Button>
            </li>
          );
        })}
      </ul>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogTitle>Clear all watch history?</DialogTitle>
          <DialogDescription>This removes every video from your history on this device. It can&apos;t be undone.</DialogDescription>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                clearHistory();
                setConfirm(false);
              }}
            >
              Clear history
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
