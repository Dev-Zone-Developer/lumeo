import Link from "next/link";
import type { PublicVideo } from "@/lib/types";
import { viewsLabel, timeAgo } from "@/lib/utils/format";
import { VideoThumbnail } from "./VideoThumbnail";

export function categoryLabel(slug: string) {
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

export function VideoCard({ video, rank }: { video: PublicVideo; rank?: number }) {
  return (
    <article className="group">
      <Link href={`/watch/${video.id}`} className="block rounded-2xl focus-visible:outline-offset-4">
        <VideoThumbnail video={video} rank={rank} />
        <div className="mt-3 flex gap-3 px-0.5">
          <span
            aria-hidden
            className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground"
          >
            {video.creator.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-[15px] font-medium leading-snug">{video.title}</h3>
            <p className="mt-1 truncate text-sm text-muted-foreground">{video.creator}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
              <span>{viewsLabel(video.views)}</span>
              <span aria-hidden className="size-[3px] rounded-full bg-current opacity-60" />
              <span suppressHydrationWarning>{timeAgo(video.createdAt)}</span>
              <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs">{categoryLabel(video.category)}</span>
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
