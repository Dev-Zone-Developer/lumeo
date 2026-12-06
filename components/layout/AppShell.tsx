"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { Header } from "./Header";
import { MobileNavigation } from "./MobileNavigation";
import { Sidebar } from "./Sidebar";

export function AppShell({ initialCollapsed, children }: { initialCollapsed: boolean; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  function toggle() {
    setCollapsed((c) => {
      const next = !c;
      // Stored in a cookie so the server can render the right width on the next load (no layout jump).
      document.cookie = `sidebar=${next ? "collapsed" : "open"}; path=/; max-age=31536000; samesite=lax`;
      return next;
    });
  }

  return (
    <div className="min-h-dvh">
      <Sidebar collapsed={collapsed} />
      <div className={cn("flex min-h-dvh flex-col transition-[padding] duration-200", collapsed ? "lg:pl-[4.5rem]" : "lg:pl-60")}>
        <Header onToggleSidebar={toggle} />
        <main className="flex-1 pb-20 lg:pb-0">{children}</main>
      </div>
      <MobileNavigation />
    </div>
  );
}
