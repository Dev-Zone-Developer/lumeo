import type { Metadata } from "next";
import { Clapperboard } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ShortsViewer } from "@/components/video/ShortsViewer";
import { listVideos } from "@/lib/database/videos";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shorts" };

export default async function ShortsPage() {
  const shorts = await listVideos({ type: "short", sort: "newest", pageSize: 10 });
  if (shorts.total === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <EmptyState icon={Clapperboard} title="No Shorts yet" description="Short vertical videos will show up here once they are published." />
      </div>
    );
  }
  return (
    <div className="h-[calc(100dvh-8.5rem)] lg:h-[calc(100dvh-3.5rem)]">
      <ShortsViewer initial={shorts} />
    </div>
  );
}
