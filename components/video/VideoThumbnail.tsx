import { Film, Flame } from "lucide-react";
import type { PublicVideo } from "@/lib/types";
import { formatDuration } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

type ThumbVideo = Pick<PublicVideo, "thumbnailUrl" | "duration"> & Partial<Pick<PublicVideo, "trending" | "type">>;

export function VideoThumbnail({
  video,
  rank,
  className,
  imgClassName,
}: {
  video: ThumbVideo;
  rank?: number;
  className?: string;
  imgClassName?: string;
}) {
  return (
    <div className={cn("relative aspect-video overflow-hidden rounded-2xl bg-muted", className)}>
      {video.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- served from our own streaming route; already sized at upload
        <img
          src={video.thumbnailUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className={cn("size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]", imgClassName)}
        />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground/60">
          <Film className="size-8" />
        </div>
      )}
      {rank !== undefined && (
        <span className="absolute left-2 top-2 flex size-7 items-center justify-center rounded-lg bg-black/70 text-sm font-semibold text-white">
          {rank}
        </span>
      )}
      {rank === undefined && video.trending && (
        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-lg bg-hot px-2 py-1 text-xs font-semibold text-white">
          <Flame className="size-3.5" /> Trending
        </span>
      )}
      {video.duration > 0 && (
        <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-xs font-medium tabular-nums text-white">
          {formatDuration(video.duration)}
        </span>
      )}
    </div>
  );
}
