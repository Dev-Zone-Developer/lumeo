"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Maximize, Minimize, Play, Volume2, VolumeX } from "lucide-react";
import { addToHistory } from "@/lib/client/history";
import { readSettings } from "@/lib/client/settings";
import type { Paginated, PublicVideo } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { viewsLabel } from "@/lib/utils/format";
import { categoryLabel } from "./VideoCard";

function Slide({
  video,
  active,
  near,
  muted,
  onToggleMute,
}: {
  video: PublicVideo;
  active: boolean;
  near: boolean;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);

  // Play only the visible short; pause and rewind the others.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (active) {
      v.volume = readSettings().volume;
      v.play().then(() => setPaused(false)).catch(() => setPaused(true));
    } else {
      v.pause();
      v.currentTime = 0;
    }
  }, [active, near]);

  useEffect(() => {
    if (ref.current) ref.current.muted = muted;
  }, [muted]);

  // Count a view and record history after the short has been on screen for 3 seconds.
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => {
      addToHistory(video);
      fetch(`/api/videos/${video.id}/view`, { method: "POST" }).catch(() => undefined);
    }, 3000);
    return () => clearTimeout(t);
  }, [active, video]);

  function toggle() {
    const v = ref.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  }

  return (
    <section
      data-slide
      aria-label={video.title}
      className="flex h-full snap-start snap-always items-center justify-center"
      style={{ scrollSnapStop: "always" }}
    >
      <div className="relative h-full w-full overflow-hidden bg-black sm:aspect-[9/16] sm:h-full sm:w-auto sm:max-w-full sm:rounded-2xl">
        {near && !failed ? (
          <video
            ref={ref}
            src={video.streamUrl}
            poster={video.thumbnailUrl ?? undefined}
            loop
            playsInline
            muted={muted}
            preload={active ? "auto" : "metadata"}
            className="size-full object-contain"
            onClick={toggle}
            onPlay={() => setPaused(false)}
            onPause={() => setPaused(true)}
            onError={() => setFailed(true)}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (bar.current && v.duration) bar.current.style.width = `${(v.currentTime / v.duration) * 100}%`;
            }}
          />
        ) : failed ? (
          <p className="flex size-full items-center justify-center p-6 text-center text-sm text-white/80">This short can&apos;t be played in your browser.</p>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          video.thumbnailUrl && <img src={video.thumbnailUrl} alt="" className="size-full object-cover" />
        )}

        {paused && active && !failed && (
          <button type="button" onClick={toggle} aria-label="Play" className="absolute inset-0 flex items-center justify-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-black/55 text-white">
              <Play className="ml-1 size-7 fill-current" />
            </span>
          </button>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 pb-5 text-white">
          <p className="mb-1.5 inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium backdrop-blur">{categoryLabel(video.category)}</p>
          <h2 className="line-clamp-2 text-base font-semibold leading-snug">
            <Link href={`/watch/${video.id}`} className="pointer-events-auto hover:underline">
              {video.title}
            </Link>
          </h2>
          <p className="mt-0.5 text-sm text-white/80">
            {video.creator}, {viewsLabel(video.views)}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "Unmute" : "Mute"}
          className="absolute right-3 top-3 flex size-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70"
        >
          {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
        </button>

        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25" role="progressbar" aria-label="Video progress">
          <div ref={bar} className="h-full w-0 bg-primary" />
        </div>
      </div>
    </section>
  );
}

export function ShortsViewer({ initial }: { initial: Paginated<PublicVideo> }) {
  const [items, setItems] = useState(initial.items);
  const [page, setPage] = useState(initial.page);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true); // browsers only allow autoplay when muted; the viewer can unmute
  const [fs, setFs] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const loading = useRef(false);

  const go = useCallback((index: number) => {
    const slides = scroller.current?.querySelectorAll<HTMLElement>("[data-slide]");
    slides?.[index]?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  // Track which slide is mostly on screen.
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const slides = Array.from(root.querySelectorAll<HTMLElement>("[data-slide]"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio >= 0.6) setActive(slides.indexOf(e.target as HTMLElement));
        }
      },
      { root, threshold: [0.6] },
    );
    slides.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [items.length]);

  // Fetch the next page when the viewer nears the end.
  useEffect(() => {
    if (!hasMore || loading.current || active < items.length - 3) return;
    loading.current = true;
    fetch(`/api/videos?type=short&page=${page + 1}&limit=${initial.pageSize}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Paginated<PublicVideo>) => {
        setItems((prev) => {
          const seen = new Set(prev.map((v) => v.id));
          return [...prev, ...d.items.filter((v) => !seen.has(v.id))];
        });
        setPage(d.page);
        setHasMore(d.hasMore);
      })
      .catch(() => setHasMore(false))
      .finally(() => {
        loading.current = false;
      });
  }, [active, hasMore, items.length, page, initial.pageSize]);

  // Keyboard navigation.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        go(Math.min(active + 1, items.length - 1));
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        go(Math.max(active - 1, 0));
      } else if (e.key === "m") setMuted((m) => !m);
      else if (e.key === " " && tag !== "BUTTON" && tag !== "A") {
        e.preventDefault();
        const v = scroller.current?.querySelectorAll<HTMLVideoElement>("video")[0];
        const current = scroller.current?.querySelectorAll<HTMLElement>("[data-slide]")[active]?.querySelector("video");
        const el = current ?? v;
        if (el) {
          if (el.paused) void el.play();
          else el.pause();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, items.length, go]);

  useEffect(() => {
    const onChange = () => setFs(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const navBtn =
    "flex size-11 items-center justify-center rounded-full bg-muted text-foreground transition-colors hover:bg-muted/70 disabled:pointer-events-none disabled:opacity-40";

  return (
    <div ref={wrap} className={cn("relative h-full bg-background", fs && "bg-black")}>
      <div
        ref={scroller}
        className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto overscroll-contain"
        style={{ scrollSnapType: "y mandatory" }}
      >
        {items.map((v, i) => (
          <Slide key={v.id} video={v} active={i === active} near={Math.abs(i - active) <= 1} muted={muted} onToggleMute={() => setMuted((m) => !m)} />
        ))}
      </div>

      <div className="absolute right-4 top-1/2 hidden -translate-y-1/2 flex-col gap-3 md:flex">
        <button type="button" className={navBtn} onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous short">
          <ChevronUp />
        </button>
        <span className="text-center text-xs tabular-nums text-muted-foreground">
          {active + 1}/{items.length}
          {hasMore ? "+" : ""}
        </span>
        <button type="button" className={navBtn} onClick={() => go(active + 1)} disabled={active >= items.length - 1} aria-label="Next short">
          <ChevronDown />
        </button>
        <button
          type="button"
          className={navBtn}
          onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen())}
          aria-label={fs ? "Exit fullscreen" : "Fullscreen"}
        >
          {fs ? <Minimize /> : <Maximize />}
        </button>
      </div>
      <button type="button" className="sr-only" onClick={() => setMuted((m) => !m)}>
        Toggle sound
      </button>
      <span className="sr-only" aria-live="polite">
        {items[active]?.title}
      </span>
    </div>
  );
}
