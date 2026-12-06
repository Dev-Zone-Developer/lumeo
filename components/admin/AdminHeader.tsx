"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import { LogoMark } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { cn } from "@/lib/utils/cn";
import { ADMIN_NAV, useAdminActive } from "./AdminSidebar";

export function AdminHeader({ username }: { username: string }) {
  const router = useRouter();
  const active = useAdminActive();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/admin/auth", { method: "DELETE" }).catch(() => undefined);
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-6">
        <Link href="/admin" className="flex items-center gap-2 lg:hidden" aria-label="Admin dashboard">
          <LogoMark />
        </Link>
        <p className="hidden text-sm text-muted-foreground sm:block">
          Signed in as <span className="font-medium text-foreground">{username}</span>
        </p>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle className="size-9" />
          <Button variant="outline" size="sm" onClick={logout} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <LogOut />} Sign out
          </Button>
        </div>
      </div>
      <nav className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 pb-2.5 lg:hidden" aria-label="Admin sections">
        {ADMIN_NAV.map(({ href, label, exact }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "inline-flex h-8 shrink-0 items-center rounded-full px-3.5 text-sm font-medium",
              active(href, exact) ? "bg-foreground text-background" : "bg-muted text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
