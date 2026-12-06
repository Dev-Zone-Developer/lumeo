import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EyeOff } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/badge";
import { HistoryRecorder } from "@/components/video/HistoryRecorder";
import { RelatedVideos } from "@/components/video/RelatedVideos";
import { categoryLabel } from "@/components/video/VideoCard";
import { VideoPlayer } from "@/components/video/VideoPlayer";
import { getSession } from "@/lib/auth/session";
import { getPublicVideo, getRelatedVideos } from "@/lib/database/videos";
import { formatDate, viewsLabel } from "@/lib/utils/format";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const video = await getPublicVideo(id);
  return video ? { title: video.title, description: video.description.slice(0, 160) || undefined } : { title: "Video not found" };
}

export default async function WatchPage({ params }: Props) {
  const { id } = await params;
  const isAdmin = !!(await getSession());
  const video = await getPublicVideo(id, isAdmin);
  if (!video) notFound();
  const related = await getRelatedVideos(video, 12);
  const isDraft = video.status === "draft";
  const long = video.description.length > 240 || video.description.split("\n").length > 3;

  return (
    <PageContainer className="max-w-[1700px]">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0">
          {isDraft && (
            <div className="mb-3 flex items-center gap-2 rounded-xl bg-amber-500/15 px-4 py-2.5 text-sm text-amber-700 dark:text-amber-400">
              <EyeOff className="size-4 shrink-0" /> This video is a draft. Only you can see it while you are signed in as admin.
            </div>
          )}
          <VideoPlayer key={video.id} video={video} className="shadow-lg" />
          {!isDraft && <HistoryRecorder video={video} />}

          <h1 className="mt-4 text-xl font-semibold leading-snug sm:text-2xl">{video.title}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-accent font-semibold text-accent-foreground">
              {video.creator.trim().charAt(0).toUpperCase() || "?"}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate font-medium">{video.creator}</p>
              <p className="text-sm text-muted-foreground">
                {viewsLabel(video.views)}
                <span className="mx-2 inline-block size-[3px] -translate-y-0.5 rounded-full bg-current opacity-60" />
                {formatDate(video.createdAt)}
              </p>
            </div>
            <Badge variant="accent" className="ml-auto">
              {categoryLabel(video.category)}
            </Badge>
          </div>

          <div className="mt-4 rounded-2xl bg-muted/60 p-4">
            {video.description ? (
              long ? (
                <details className="group">
                  <summary className="cursor-pointer list-none">
                    <p className="line-clamp-3 whitespace-pre-line text-sm group-open:line-clamp-none">{video.description}</p>
                    <span className="mt-2 inline-block text-sm font-medium text-primary group-open:hidden">Show more</span>
                    <span className="mt-2 hidden text-sm font-medium text-primary group-open:inline-block">Show less</span>
                  </summary>
                </details>
              ) : (
                <p className="whitespace-pre-line text-sm">{video.description}</p>
              )
            ) : (
              <p className="text-sm text-muted-foreground">No description.</p>
            )}
            {video.tags.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {video.tags.map((t) => (
                  <li key={t} className="rounded-full bg-background px-2.5 py-0.5 text-xs text-muted-foreground">
                    #{t}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside aria-labelledby="related">
          <h2 id="related" className="mb-3 text-base font-semibold">
            Related videos
          </h2>
          <RelatedVideos videos={related} />
        </aside>
      </div>
    </PageContainer>
  );
}
