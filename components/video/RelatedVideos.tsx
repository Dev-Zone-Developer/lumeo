import Link from "next/link";
import type { PublicVideo } from "@/lib/types";
import { viewsLabel, timeAgo } from "@/lib/utils/format";
import { VideoThumbnail } from "./VideoThumbnail";

export function RelatedVideos({ videos }: { videos: PublicVideo[] }) {
  if (videos.length === 0) {
    return <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">No other videos yet. Check back soon.</p>;
  }
  return (
    <ul className="space-y-3">
      {videos.map((v) => (
        <li key={v.id}>
          <Link href={`/watch/${v.id}`} className="group flex gap-3 rounded-xl">
            <VideoThumbnail video={v} className="w-40 shrink-0 rounded-xl sm:w-44" />
            <div className="min-w-0 py-0.5">
              <h3 className="line-clamp-2 text-sm font-medium leading-snug">{v.title}</h3>
              <p className="mt-1 truncate text-[13px] text-muted-foreground">{v.creator}</p>
              <p className="text-[13px] text-muted-foreground">
                {viewsLabel(v.views)}
                <span className="mx-1.5 inline-block size-[3px] -translate-y-0.5 rounded-full bg-current opacity-60" />
                <span suppressHydrationWarning>{timeAgo(v.createdAt)}</span>
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
