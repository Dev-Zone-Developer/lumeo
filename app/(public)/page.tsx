import { Suspense } from "react";
import Link from "next/link";
import { SearchX, Video } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { VideoGridSkeleton } from "@/components/ui/PageLoader";
import { CategoryFilter, SortTabs } from "@/components/video/CategoryFilter";
import { categoryLabel } from "@/components/video/VideoCard";
import { VideoFeed } from "@/components/video/VideoFeed";
import { VideoGrid } from "@/components/video/VideoGrid";
import { listCategories } from "@/lib/database/categories";
import { listVideos } from "@/lib/database/videos";
import { first, type RawSearchParams } from "@/lib/utils/search-params";

export const dynamic = "force-dynamic";

const FEATURED_MAX = 4;

async function Feed({ q, category, sort, hideFeatured }: { q: string; category: string; sort: "newest" | "popular"; hideFeatured: boolean }) {
  const result = await listVideos({ q: q || undefined, category: category === "all" ? undefined : category, sort, pageSize: 24, excludeFeatured: hideFeatured });

  if (result.total === 0) {
    if (q) {
      return (
        <EmptyState
          icon={SearchX}
          title={`No videos found for “${q}”`}
          description="Check the spelling or try different keywords."
          action={<Button asChild variant="secondary"><Link href="/">Clear search</Link></Button>}
        />
      );
    }
    if (category !== "all") {
      return (
        <EmptyState
          icon={Video}
          title={`No ${categoryLabel(category)} videos yet`}
          description="Nothing has been published in this category."
          action={<Button asChild variant="secondary"><Link href="/">See all videos</Link></Button>}
        />
      );
    }
    return <EmptyState icon={Video} title="No videos yet" description="Videos will appear here as soon as they are published. Check back soon." />;
  }

  const query = new URLSearchParams({ sort });
  if (hideFeatured) query.set("excludeFeatured", "1");
  if (q) query.set("q", q);
  if (category !== "all") query.set("category", category);
  return <VideoFeed initial={result} query={query.toString()} />;
}

async function Featured() {
  const { items } = await listVideos({ featuredOnly: true, pageSize: FEATURED_MAX, sort: "newest" });
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="featured" className="mb-9">
      <h2 id="featured" className="mb-3 text-lg font-semibold">
        Featured
      </h2>
      <VideoGrid videos={items} />
    </section>
  );
}

export default async function HomePage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const sp = await searchParams;
  const q = (first(sp.q) ?? "").trim().slice(0, 100);
  const categories = await listCategories();
  const requested = first(sp.category) ?? "all";
  const category = categories.some((c) => c.slug === requested) ? requested : "all";
  const sort = first(sp.sort) === "popular" ? "popular" : "newest";
  const filtered = Boolean(q) || category !== "all";
  const showFeatured = !filtered && sort === "newest";
  // Featured videos leave the main grid only when they all fit in the featured row.
  const featuredTotal = showFeatured ? (await listVideos({ featuredOnly: true, pageSize: 1 })).total : 0;
  const hasFeatured = featuredTotal > 0 && featuredTotal <= FEATURED_MAX;
  const params = { q: q || undefined, sort: sort === "popular" ? "popular" : undefined };

  return (
    <PageContainer>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CategoryFilter categories={categories} active={category} basePath="/" params={params} />
        <SortTabs
          options={[
            { value: "newest", label: "Newest" },
            { value: "popular", label: "Popular" },
          ]}
          active={sort}
          basePath="/"
          params={{ q: q || undefined, category: category === "all" ? undefined : category }}
        />
      </div>

      {q && (
        <p className="mb-5 text-sm text-muted-foreground">
          Showing results for <span className="font-medium text-foreground">“{q}”</span>
        </p>
      )}

      {showFeatured && (
        <Suspense fallback={null}>
          <Featured />
        </Suspense>
      )}

      <Suspense key={`${q}|${category}|${sort}`} fallback={<VideoGridSkeleton />}>
        <Feed q={q} category={category} sort={sort} hideFeatured={showFeatured && hasFeatured} />
      </Suspense>
    </PageContainer>
  );
}
