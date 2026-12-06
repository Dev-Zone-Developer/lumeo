import Link from "next/link";
import { Film, Plus, Search } from "lucide-react";
import { Pagination } from "@/components/admin/Pagination";
import { VideoTable } from "@/components/admin/VideoTable";
import { PageHeading } from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/input";
import { listCategories } from "@/lib/database/categories";
import { listVideos } from "@/lib/database/videos";
import { first, type RawSearchParams } from "@/lib/utils/search-params";

export const metadata = { title: "Videos" };

export default async function AdminVideosPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const sp = await searchParams;
  const q = (first(sp.q) ?? "").trim().slice(0, 100);
  const category = first(sp.category) ?? "";
  const statusRaw = first(sp.status);
  const status = statusRaw === "published" || statusRaw === "draft" ? statusRaw : "all";
  const page = Number(first(sp.page)) || 1;
  const categories = await listCategories();

  const result = await listVideos({ q: q || undefined, category: category || undefined, status, type: "all", sort: "newest", page, pageSize: 12 });
  const filtered = Boolean(q || category || status !== "all");

  return (
    <>
      <PageHeading title="Videos" description={`${result.total} ${result.total === 1 ? "video" : "videos"}${filtered ? " match your filters" : ""}`}>
        <Button asChild>
          <Link href="/admin/videos/new">
            <Plus /> Upload video
          </Link>
        </Button>
      </PageHeading>

      <form method="get" action="/admin/videos" className="mb-5 grid gap-2 sm:grid-cols-[1fr_11rem_10rem_auto]" role="search">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Search title or description" className="pl-10" aria-label="Search videos" />
        </div>
        <Select name="category" defaultValue={category} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select name="status" defaultValue={status} aria-label="Status">
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </Select>
        <div className="flex gap-2">
          <Button type="submit" variant="secondary">
            Filter
          </Button>
          {filtered && (
            <Button asChild variant="ghost">
              <Link href="/admin/videos">Reset</Link>
            </Button>
          )}
        </div>
      </form>

      {result.total === 0 ? (
        <EmptyState
          icon={Film}
          title={filtered ? "No videos match those filters" : "No videos yet"}
          description={filtered ? "Try a different search or reset the filters." : "Upload your first video to see it here."}
          action={
            <Button asChild>
              <Link href={filtered ? "/admin/videos" : "/admin/videos/new"}>{filtered ? "Reset filters" : "Upload video"}</Link>
            </Button>
          }
        />
      ) : (
        <>
          <VideoTable videos={result.items} />
          <Pagination page={result.page} totalPages={result.totalPages} basePath="/admin/videos" params={{ q: q || undefined, category: category || undefined, status: status === "all" ? undefined : status }} />
        </>
      )}
    </>
  );
}
