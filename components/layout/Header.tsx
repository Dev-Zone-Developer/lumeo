"use client";

import { Suspense, useState } from "react";
import { ArrowLeft, PanelLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";
import { UserMenu } from "./UserMenu";

export function Header({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const [mobileSearch, setMobileSearch] = useState(false);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur sm:px-4 lg:px-6">
      {mobileSearch ? (
        <div className="flex w-full items-center gap-2 sm:hidden">
          <Button variant="ghost" size="icon-sm" onClick={() => setMobileSearch(false)} aria-label="Close search">
            <ArrowLeft />
          </Button>
          <Suspense fallback={<div className="h-10 w-full rounded-full bg-muted" />}>
            <SearchBox autoFocus onDone={() => setMobileSearch(false)} />
          </Suspense>
        </div>
      ) : null}

      <div className={mobileSearch ? "hidden w-full items-center gap-2 sm:flex" : "flex w-full items-center gap-2"}>
        <Button variant="ghost" size="icon-sm" className="hidden lg:inline-flex" onClick={onToggleSidebar} aria-label="Toggle sidebar">
          <PanelLeft />
        </Button>
        <Logo className="lg:hidden" />

        <div className="mx-auto hidden w-full max-w-xl flex-1 sm:block">
          <Suspense fallback={<div className="h-10 w-full rounded-full bg-muted" />}>
            <SearchBox />
          </Suspense>
        </div>

        <div className="ml-auto flex items-center gap-1 sm:ml-0">
          <Button variant="ghost" size="icon-sm" className="sm:hidden" onClick={() => setMobileSearch(true)} aria-label="Search">
            <Search />
          </Button>
          <ThemeToggle className="size-9" />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
