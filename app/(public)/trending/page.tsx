import { Suspense } from "react";
import type { Metadata } from "next";
import { Flame } from "lucide-react";
import { PageContainer, PageHeading } from "@/components/layout/PageContainer";
import { EmptyState } from "@/components/ui/EmptyState";
import { VideoGridSkeleton } from "@/components/ui/PageLoader";
import { CategoryFilter, SortTabs } from "@/components/video/CategoryFilter";
import { VideoFeed } from "@/components/video/VideoFeed";
import { listCategories } from "@/lib/database/categories";
import { listVideos } from "@/lib/database/videos";
import { first, type RawSearchParams } from "@/lib/utils/search-params";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Trending" };

async function Feed({ category, sort }: { category: string; sort: "trending" | "popular" }) {
  // Only videos that have actually been watched can trend; nothing is invented.
  const result = await listVideos({ category: category === "all" ? undefined : category, sort, minViews: 1, pageSize: 24 });
  if (result.total === 0) {
    return (
      <EmptyState
        icon={Flame}
        title="Nothing is trending yet"
        description="Videos show up here once people start watching them. The ranking favours videos that gain views quickly after they are published."
      />
    );
  }
  const query = new URLSearchParams({ sort, minViews: "1" });
  if (category !== "all") query.set("category", category);
  return <VideoFeed initial={result} query={query.toString()} showRank />;
}

export default async function TrendingPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const sp = await searchParams;
  const categories = await listCategories();
  const requested = first(sp.category) ?? "all";
  const category = categories.some((c) => c.slug === requested) ? requested : "all";
  const sort = first(sp.sort) === "popular" ? "popular" : "trending";

  return (
    <PageContainer>
      <PageHeading title="Trending" description="Ranked by recent views, with newer videos given a head start.">
        <SortTabs
          options={[
            { value: "trending", label: "Trending now" },
            { value: "popular", label: "Most viewed" },
          ]}
          active={sort}
          basePath="/trending"
          params={{ category: category === "all" ? undefined : category }}
        />
      </PageHeading>
      <div className="mb-6">
        <CategoryFilter categories={categories} active={category} basePath="/trending" params={{ sort: sort === "popular" ? "popular" : undefined }} />
      </div>
      <Suspense key={`${category}|${sort}`} fallback={<VideoGridSkeleton />}>
        <Feed category={category} sort={sort} />
      </Suspense>
    </PageContainer>
  );
}
