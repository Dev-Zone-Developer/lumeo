import Link from "next/link";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

function href(basePath: string, params: Record<string, string | undefined>, patch: Record<string, string | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, ...patch })) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `${basePath}?${s}` : basePath;
}

const pill = "inline-flex h-9 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors";

export function CategoryFilter({
  categories,
  active,
  basePath,
  params,
}: {
  categories: Category[];
  active: string;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  const all = [{ slug: "all", name: "All" }, ...categories];
  return (
    <nav aria-label="Categories" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
      {all.map((c) => {
        const isActive = c.slug === active;
        return (
          <Link
            key={c.slug}
            href={href(basePath, params, { category: c.slug === "all" ? undefined : c.slug })}
            aria-current={isActive ? "true" : undefined}
            className={cn(pill, isActive ? "bg-foreground text-background" : "bg-muted text-foreground hover:bg-muted/70")}
          >
            {c.name}
          </Link>
        );
      })}
    </nav>
  );
}

export function SortTabs({
  options,
  active,
  basePath,
  params,
}: {
  options: { value: string; label: string }[];
  active: string;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  return (
    <div role="group" aria-label="Sort videos" className="inline-flex rounded-full bg-muted p-1">
      {options.map((o, i) => (
        <Link
          key={o.value}
          href={href(basePath, params, { sort: i === 0 ? undefined : o.value })}
          aria-current={o.value === active ? "true" : undefined}
          className={cn(
            "inline-flex h-8 items-center rounded-full px-4 text-sm font-medium transition-colors",
            o.value === active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}
