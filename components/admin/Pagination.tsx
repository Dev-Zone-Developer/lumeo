import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

function hrefFor(basePath: string, params: Record<string, string | undefined>, page: number) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
  if (page > 1) p.set("page", String(page));
  const s = p.toString();
  return s ? `${basePath}?${s}` : basePath;
}

export function Pagination({ page, totalPages, basePath, params }: { page: number; totalPages: number; basePath: string; params: Record<string, string | undefined> }) {
  if (totalPages <= 1) return null;
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const list = [...pages].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const item = "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-sm font-medium";
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-1">
      {page > 1 ? (
        <Link href={hrefFor(basePath, params, page - 1)} className={cn(item, "hover:bg-muted")} aria-label="Previous page">
          <ChevronLeft className="size-4" />
        </Link>
      ) : null}
      {list.map((n, i) => (
        <span key={n} className="flex items-center gap-1">
          {i > 0 && n - list[i - 1] > 1 && <span className="px-1 text-muted-foreground">…</span>}
          <Link
            href={hrefFor(basePath, params, n)}
            aria-current={n === page ? "page" : undefined}
            className={cn(item, n === page ? "bg-foreground text-background" : "hover:bg-muted")}
          >
            {n}
          </Link>
        </span>
      ))}
      {page < totalPages ? (
        <Link href={hrefFor(basePath, params, page + 1)} className={cn(item, "hover:bg-muted")} aria-label="Next page">
          <ChevronRight className="size-4" />
        </Link>
      ) : null}
    </nav>
  );
}
