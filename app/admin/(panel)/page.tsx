import Link from "next/link";
import { Eye, FileClock, Film, Layers, Plus, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/layout/PageContainer";
import { getRecentViews } from "@/lib/database/analytics";
import { countCategories } from "@/lib/database/categories";
import { getStats, listVideos } from "@/lib/database/videos";
import { formatDate, formatViews } from "@/lib/utils/format";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboard() {
  const [stats, categories, week, recent] = await Promise.all([
    getStats(),
    countCategories(),
    getRecentViews(7),
    listVideos({ status: "all", type: "all", sort: "newest", pageSize: 5 }),
  ]);
  const cards = [
    { label: "Total videos", value: stats.total, icon: Film },
    { label: "Published", value: stats.published, icon: Radio },
    { label: "Drafts", value: stats.drafts, icon: FileClock },
    { label: "Total views", value: stats.views, icon: Eye },
    { label: "Categories", value: categories, icon: Layers },
  ];
  const max = Math.max(1, ...week.map((d) => d.views));

  return (
    <>
      <PageHeading title="Dashboard" description="A quick look at what's on the site.">
        <Button asChild>
          <Link href="/admin/videos/new">
            <Plus /> Upload video
          </Link>
        </Button>
      </PageHeading>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border bg-card p-4 first:col-span-2 lg:first:col-span-1">
            <Icon className="size-5 text-muted-foreground" />
            <p className="mt-3 text-2xl font-semibold tabular-nums">{value.toLocaleString("en")}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border bg-card p-5" aria-labelledby="week">
          <h2 id="week" className="font-semibold">
            Views in the last 7 days
          </h2>
          <p className="text-sm text-muted-foreground">{week.reduce((s, d) => s + d.views, 0).toLocaleString("en")} counted views</p>
          <div className="mt-5 flex h-40 gap-2" role="img" aria-label={`Daily views: ${week.map((d) => `${d.date} ${d.views}`).join(", ")}`}>
            {week.map((d) => (
              <div key={d.date} className="flex h-full flex-1 flex-col items-center gap-1.5">
                <div className="relative w-full flex-1">
                  <div
                    className="absolute inset-x-0 bottom-0 rounded-t-md bg-primary"
                    style={{ height: `${d.views ? Math.max(6, (d.views / max) * 88) : 2}%`, opacity: d.views ? 1 : 0.25 }}
                  >
                    {d.views > 0 && <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] tabular-nums text-muted-foreground">{formatViews(d.views)}</span>}
                  </div>
                </div>
                <span className="text-[11px] text-muted-foreground">{new Date(d.date + "T00:00:00Z").toLocaleDateString("en", { weekday: "short", timeZone: "UTC" })}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5" aria-labelledby="recent">
          <div className="flex items-center justify-between">
            <h2 id="recent" className="font-semibold">
              Latest uploads
            </h2>
            <Link href="/admin/videos" className="text-sm font-medium text-primary hover:underline">
              See all
            </Link>
          </div>
          {recent.items.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Nothing uploaded yet. Upload your first video to get started.</p>
          ) : (
            <ul className="mt-3 divide-y">
              {recent.items.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/admin/videos/${v.id}/edit`} className="min-w-0 truncate text-sm font-medium hover:underline">
                    {v.title}
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground">{v.status === "draft" ? "Draft, " : ""}{formatDate(v.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
