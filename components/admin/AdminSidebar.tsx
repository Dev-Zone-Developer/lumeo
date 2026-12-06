"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, LayoutDashboard, MessageSquareText, Plus, Video } from "lucide-react";
import { LogoMark } from "@/components/layout/Logo";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils/cn";

export const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/videos", label: "Videos", icon: Video, exact: false },
  { href: "/admin/videos/new", label: "Upload", icon: Plus, exact: true },
  { href: "/admin/feedback", label: "Feedback", icon: MessageSquareText, exact: false },
];

export function useAdminActive() {
  const pathname = usePathname();
  return (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    // "Videos" stays active for list/edit pages but not for the separate Upload entry
    if (href === "/admin/videos") return pathname === href || (pathname.startsWith("/admin/videos/") && pathname !== "/admin/videos/new");
    return pathname.startsWith(href);
  };
}

export function AdminSidebar() {
  const active = useAdminActive();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-background lg:flex" aria-label="Admin">
      <div className="flex h-14 items-center gap-2.5 px-5">
        <LogoMark />
        <div className="leading-tight">
          <p className="text-[15px] font-semibold">{SITE_NAME}</p>
          <p className="text-xs text-muted-foreground">Admin</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-3">
        {ADMIN_NAV.map(({ href, label, icon: Icon, exact }) => {
          const on = active(href, exact);
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "relative flex h-11 items-center gap-3.5 rounded-xl px-3.5 text-sm font-medium transition-colors",
                on ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {on && <span className="absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-r-full bg-primary" aria-hidden />}
              <Icon className="size-5" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t p-3">
        <a href="/" target="_blank" rel="noreferrer" className="flex h-10 items-center gap-3.5 rounded-xl px-3.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
          <ExternalLink className="size-4" /> View site
        </a>
      </div>
    </aside>
  );
}
