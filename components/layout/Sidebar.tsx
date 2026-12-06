"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { User } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Logo } from "./Logo";
import { isActive, PRIMARY_NAV, SECONDARY_NAV, type NavItem } from "./nav";

function NavLink({ item, collapsed, active }: { item: NavItem; collapsed: boolean; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-11 items-center gap-3.5 rounded-xl px-3.5 text-sm font-medium transition-colors",
        collapsed && "justify-center px-0",
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {active && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-primary" aria-hidden />}
      <Icon className="size-5 shrink-0" />
      {collapsed ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
    </Link>
  );
}

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();
  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 hidden flex-col border-r bg-background transition-[width] duration-200 lg:flex",
        collapsed ? "w-[4.5rem]" : "w-60",
      )}
      aria-label="Primary"
    >
      <div className={cn("flex h-14 shrink-0 items-center", collapsed ? "justify-center" : "px-5")}>
        <Logo collapsed={collapsed} />
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {PRIMARY_NAV.map((item) => (
          <NavLink key={item.href} item={item} collapsed={collapsed} active={isActive(pathname, item.href)} />
        ))}
        <div className="!my-3 border-t" role="separator" />
        {SECONDARY_NAV.map((item) => (
          <NavLink key={item.href} item={item} collapsed={collapsed} active={isActive(pathname, item.href)} />
        ))}
      </nav>
      <div className="border-t p-3">
        <Link
          href="/settings"
          title={collapsed ? "Guest · Settings" : undefined}
          className={cn("flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted", collapsed && "justify-center")}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <User className="size-[18px]" />
          </span>
          {!collapsed && (
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-medium">Guest</span>
              <span className="block truncate text-xs text-muted-foreground">Saved on this device</span>
            </span>
          )}
        </Link>
      </div>
    </aside>
  );
}
