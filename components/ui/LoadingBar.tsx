"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { progress } from "@/lib/client/progress";

const server: { visible: boolean; value: number } = { visible: false, value: 0 };

/** Slim top-of-page progress bar. Starts the instant an internal link is clicked and ends when the new route renders. */
export function LoadingBar() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const state = useSyncExternalStore(progress.subscribe, progress.getState, () => server);

  // Route is ready -> finish.
  useEffect(() => {
    progress.done();
  }, [pathname, search]);

  // Route change is starting -> begin.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      progress.start();
    };
    const onPop = () => progress.start();
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]"
      style={{ opacity: state.visible ? 1 : 0, transition: "opacity 220ms ease-out" }}
    >
      <div
        className="h-full rounded-r-full bg-primary shadow-[0_0_10px_var(--primary)]"
        style={{ width: `${state.value}%`, transition: state.value === 100 ? "width 160ms ease-out" : "width 220ms linear" }}
      />
    </div>
  );
}
