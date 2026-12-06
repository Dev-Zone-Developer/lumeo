import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-primary text-primary-foreground", className)}>
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden>
        <path d="M8.2 5.4c0-1.2 1.3-1.9 2.3-1.3l8.6 5.6c.9.6.9 1.9 0 2.5l-8.6 5.6c-1 .6-2.3-.1-2.3-1.3V5.4Z" />
        <circle cx="4.4" cy="12" r="1.6" />
      </svg>
    </span>
  );
}

export function Logo({ collapsed = false, className }: { collapsed?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2.5 rounded-xl", className)} aria-label={`${SITE_NAME} home`}>
      <LogoMark />
      {!collapsed && <span className="text-[1.15rem] font-semibold tracking-tight">{SITE_NAME}</span>}
    </Link>
  );
}
