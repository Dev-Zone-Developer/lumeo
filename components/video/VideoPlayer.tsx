"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlertTriangle, Loader2, Play, RotateCcw } from "lucide-react";
import { readSettings } from "@/lib/client/settings";
import type { PublicVideo } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { VideoControls } from "./VideoControls";

const noopSubscribe = () => () => {};
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

export function VideoPlayer({ video, className }: { video: PublicVideo; className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const vref = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counted = useRef(false);
  const menuOpen = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(video.duration || 0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [error, setError] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [attempt, setAttempt] = useState(0);

  const pipSupported = useSyncExternalStore(
    noopSubscribe,
    () => typeof document !== "undefined" && !!document.pictureInPictureEnabled,
    () => false,
  );

  /* ---------- controls visibility ---------- */
  const wake = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (!menuOpen.current && vref.current && !vref.current.paused) setControlsVisible(false);
    }, 2600);
  }, []);

  /* ---------- actions ---------- */
  const togglePlay = useCallback(() => {
    const v = vref.current;
    if (!v) return;
    if (v.paused || v.ended) void v.play().catch(() => undefined);
    else v.pause();
  }, []);

  const seek = useCallback((t: number) => {
    const v = vref.current;
    if (!v) return;
    v.currentTime = clamp(t, 0, v.duration || 0);
    setTime(v.currentTime);
  }, []);

  const skip = useCallback((delta: number) => seek((vref.current?.currentTime ?? 0) + delta), [seek]);

  const changeVolume = useCallback((val: number) => {
    const v = vref.current;
    if (!v) return;
    const next = clamp(val, 0, 1);
    v.volume = next;
    v.muted = next === 0;
  }, []);

  const toggleMute = useCallback(() => {
    const v = vref.current;
    if (!v) return;
    if (v.muted || v.volume === 0) {
      v.muted = false;
      if (v.volume === 0) v.volume = 0.5;
    } else v.muted = true;
  }, []);

  const changeRate = useCallback((r: number) => {
    if (vref.current) vref.current.playbackRate = r;
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const wrap = wrapRef.current;
    const v = vref.current as WebkitVideo | null;
    if (!wrap || !v) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (wrap.requestFullscreen) await wrap.requestFullscreen();
      else v.webkitEnterFullscreen?.(); // iPhone Safari
    } catch {
      v.webkitEnterFullscreen?.();
    }
  }, []);

  const togglePip = useCallback(async () => {
    const v = vref.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v.requestPictureInPicture();
    } catch {
      /* not allowed right now */
    }
  }, []);

  /* ---------- setup: volume preference + autoplay ---------- */
  useEffect(() => {
    const v = vref.current;
    if (!v) return;
    const prefs = readSettings();
    v.volume = prefs.volume;
    if (prefs.autoplay) {
      v.play().catch(() => {
        // Browsers can block autoplay with sound; fall back to muted playback.
        v.muted = true;
        v.play().catch(() => undefined);
      });
    }
  }, [attempt]);

  /* ---------- fullscreen state ---------- */
  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === wrapRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  /* ---------- keyboard shortcuts ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      const tag = t?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || t?.isContentEditable) return;
      const onButton = tag === "BUTTON" || tag === "A";
      const k = e.key;
      let handled = true;
      if (k === " " || k === "Spacebar") {
        if (onButton) return;
        togglePlay();
      } else if (k === "k" || k === "K") togglePlay();
      else if (k === "ArrowLeft") skip(-5);
      else if (k === "ArrowRight") skip(5);
      else if (k === "j" || k === "J") skip(-10);
      else if (k === "l" || k === "L") skip(10);
      else if (k === "ArrowUp") changeVolume((vref.current?.volume ?? 1) + 0.05);
      else if (k === "ArrowDown") changeVolume((vref.current?.volume ?? 1) - 0.05);
      else if (k === "m" || k === "M") toggleMute();
      else if (k === "f" || k === "F") void toggleFullscreen();
      else if (k === "p" || k === "P") void togglePip();
      else if (k === "Home") seek(0);
      else if (k === "End") seek((vref.current?.duration ?? 0) - 0.1);
      else if (k === ">" || k === ".") {
        const r = clamp((vref.current?.playbackRate ?? 1) + 0.25, 0.25, 2);
        changeRate(r);
      } else if (k === "<" || k === ",") {
        const r = clamp((vref.current?.playbackRate ?? 1) - 0.25, 0.25, 2);
        changeRate(r);
      } else if (/^[0-9]$/.test(k)) seek(((vref.current?.duration ?? 0) * Number(k)) / 10);
      else handled = false;
      if (handled) {
        e.preventDefault();
        wake();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, skip, changeVolume, toggleMute, toggleFullscreen, togglePip, seek, changeRate, wake]);

  useEffect(() => () => void (hideTimer.current && clearTimeout(hideTimer.current)), []);

  /* ---------- media events ---------- */
  function onTimeUpdate() {
    const v = vref.current;
    if (!v) return;
    setTime(v.currentTime);
    if (v.buffered.length) {
      for (let i = 0; i < v.buffered.length; i++) {
        if (v.currentTime >= v.buffered.start(i) && v.currentTime <= v.buffered.end(i)) setBuffered(v.buffered.end(i));
      }
    }
    // Count a view once the viewer has genuinely watched for a few seconds.
    if (!counted.current && v.currentTime >= Math.min(5, (v.duration || 5) / 2)) {
      counted.current = true;
      fetch(`/api/videos/${video.id}/view`, { method: "POST" }).catch(() => undefined);
    }
  }

  const visible = controlsVisible || !playing || !started;

  return (
    <div
      ref={wrapRef}
      className={cn(
        "group relative aspect-video w-full select-none overflow-hidden rounded-2xl bg-black",
        isFullscreen && "rounded-none",
        !visible && playing && "cursor-none",
        className,
      )}
      onMouseMove={wake}
      onTouchStart={wake}
      onFocusCapture={wake}
      onMouseLeave={() => playing && !menuOpen.current && setControlsVisible(false)}
    >
      <video
        key={attempt}
        ref={vref}
        src={video.streamUrl}
        poster={video.thumbnailUrl ?? undefined}
        preload="metadata"
        playsInline
        className="size-full bg-black object-contain"
        onClick={() => {
          togglePlay();
          wake();
        }}
        onDoubleClick={() => void toggleFullscreen()}
        onPlay={() => {
          setPlaying(true);
          setStarted(true);
          wake();
        }}
        onPause={() => {
          setPlaying(false);
          setControlsVisible(true);
        }}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={onTimeUpdate}
        onProgress={onTimeUpdate}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || video.duration || 0)}
        onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onWaiting={() => setWaiting(true)}
        onCanPlay={() => setWaiting(false)}
        onPlaying={() => setWaiting(false)}
        onSeeking={() => setWaiting(true)}
        onSeeked={() => setWaiting(false)}
        onVolumeChange={(e) => {
          setVolume(e.currentTarget.volume);
          setMuted(e.currentTarget.muted);
        }}
        onRateChange={(e) => setRate(e.currentTarget.playbackRate)}
        onError={() => {
          setError(true);
          setWaiting(false);
        }}
      />

      {waiting && !error && started && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Loader2 className="size-10 animate-spin text-white/90" />
        </div>
      )}

      {!playing && !started && !error && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className="absolute inset-0 flex items-center justify-center bg-black/10 transition-colors hover:bg-black/20"
        >
          <span className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg sm:size-20">
            <Play className="ml-1 size-7 fill-current sm:size-9" />
          </span>
        </button>
      )}

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center text-white">
          <AlertTriangle className="size-9 text-amber-400" />
          <p className="max-w-sm text-sm">
            This video couldn&apos;t be played. Some browsers can&apos;t decode every MOV or MP4 file. Try another browser, or ask the uploader for an H.264 MP4.
          </p>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 text-sm font-medium hover:bg-white/25"
            onClick={() => {
              setError(false);
              setWaiting(true);
              setStarted(false);
              setAttempt((a) => a + 1);
            }}
          >
            <RotateCcw className="size-4" /> Try again
          </button>
        </div>
      )}

      {!error && (
        <VideoControls
          playing={playing}
          time={time}
          duration={duration}
          buffered={buffered}
          volume={volume}
          muted={muted}
          rate={rate}
          isFullscreen={isFullscreen}
          pipSupported={pipSupported}
          visible={visible}
          onTogglePlay={togglePlay}
          onSeek={seek}
          onVolume={changeVolume}
          onToggleMute={toggleMute}
          onRate={changeRate}
          onFullscreen={() => void toggleFullscreen()}
          onPip={() => void togglePip()}
          onMenuChange={(open) => {
            menuOpen.current = open;
            if (!open) wake();
          }}
        />
      )}
    </div>
  );
}
