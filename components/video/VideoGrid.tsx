import type { PublicVideo } from "@/lib/types";
import { VideoCard } from "./VideoCard";

export const GRID_CLASS = "grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4";

export function VideoGrid({ videos, showRank = false, startRank = 1 }: { videos: PublicVideo[]; showRank?: boolean; startRank?: number }) {
  return (
    <div className={GRID_CLASS}>
      {videos.map((v, i) => (
        <VideoCard key={v.id} video={v} rank={showRank ? startRank + i : undefined} />
      ))}
    </div>
  );
}
