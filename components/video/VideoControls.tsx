"use client";

import { useState } from "react";
import { Maximize, Minimize, Pause, PictureInPicture2, Play, Volume1, Volume2, VolumeX } from "lucide-react";
import { formatDuration } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export interface ControlsProps {
  playing: boolean;
  time: number;
  duration: number;
  buffered: number;
  volume: number;
  muted: boolean;
  rate: number;
  isFullscreen: boolean;
  pipSupported: boolean;
  visible: boolean;
  onTogglePlay: () => void;
  onSeek: (t: number) => void;
  onVolume: (v: number) => void;
  onToggleMute: () => void;
  onRate: (r: number) => void;
  onFullscreen: () => void;
  onPip: () => void;
  onMenuChange: (open: boolean) => void;
}

const iconBtn =
  "flex size-9 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15 focus-visible:outline-white sm:size-10 [&_svg]:size-5";

export function VideoControls(p: ControlsProps) {
  const [speedOpen, setSpeedOpen] = useState(false);
  const pct = p.duration > 0 ? (p.time / p.duration) * 100 : 0;
  const buf = p.duration > 0 ? (p.buffered / p.duration) * 100 : 0;
  const VolumeIcon = p.muted || p.volume === 0 ? VolumeX : p.volume < 0.5 ? Volume1 : Volume2;

  return (
    <div
      className={cn(
        "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-2.5 pb-1.5 pt-12 transition-opacity duration-200 sm:px-4 sm:pb-2.5",
        p.visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <input
        type="range"
        className="player-range"
        min={0}
        max={p.duration || 0}
        step={0.1}
        value={Math.min(p.time, p.duration || 0)}
        onChange={(e) => p.onSeek(Number(e.target.value))}
        style={{ ["--fill" as string]: `${pct}%`, ["--buf" as string]: `${Math.max(buf, pct)}%` }}
        aria-label="Seek"
        aria-valuetext={`${formatDuration(p.time)} of ${formatDuration(p.duration)}`}
      />
      <div className="flex items-center gap-0.5 text-white">
        <button type="button" className={iconBtn} onClick={p.onTogglePlay} aria-label={p.playing ? "Pause (k)" : "Play (k)"}>
          {p.playing ? <Pause className="fill-current" /> : <Play className="fill-current" />}
        </button>

        <div className="group/vol flex items-center">
          <button type="button" className={iconBtn} onClick={p.onToggleMute} aria-label={p.muted ? "Unmute (m)" : "Mute (m)"}>
            <VolumeIcon />
          </button>
          <input
            type="range"
            className="player-range hidden w-0 opacity-0 transition-all duration-200 group-hover/vol:ml-1 group-hover/vol:w-20 group-hover/vol:opacity-100 group-focus-within/vol:ml-1 group-focus-within/vol:w-20 group-focus-within/vol:opacity-100 sm:block"
            min={0}
            max={1}
            step={0.02}
            value={p.muted ? 0 : p.volume}
            onChange={(e) => p.onVolume(Number(e.target.value))}
            style={{ ["--fill" as string]: `${(p.muted ? 0 : p.volume) * 100}%`, ["--buf" as string]: `${(p.muted ? 0 : p.volume) * 100}%` }}
            aria-label="Volume"
          />
        </div>

        <span className="ml-1.5 select-none text-xs tabular-nums sm:text-sm">
          {formatDuration(p.time)} <span className="opacity-60">/ {formatDuration(p.duration)}</span>
        </span>

        <div className="ml-auto flex items-center gap-0.5">
          <div className="relative">
            <button
              type="button"
              className={cn(iconBtn, "w-auto min-w-9 px-2 text-sm font-medium tabular-nums")}
              onClick={() => {
                setSpeedOpen((o) => {
                  p.onMenuChange(!o);
                  return !o;
                });
              }}
              aria-haspopup="menu"
              aria-expanded={speedOpen}
              aria-label={`Playback speed ${p.rate}x`}
            >
              {p.rate}x
            </button>
            {speedOpen && (
              <div role="menu" className="absolute bottom-11 right-0 w-24 rounded-xl border border-white/10 bg-black/90 p-1 backdrop-blur">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="menuitemradio"
                    aria-checked={s === p.rate}
                    onClick={() => {
                      p.onRate(s);
                      setSpeedOpen(false);
                      p.onMenuChange(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm text-white hover:bg-white/15",
                      s === p.rate && "bg-white/15 font-semibold",
                    )}
                  >
                    {s === 1 ? "Normal" : `${s}x`}
                  </button>
                ))}
              </div>
            )}
          </div>
          {p.pipSupported && (
            <button type="button" className={iconBtn} onClick={p.onPip} aria-label="Picture in picture (p)">
              <PictureInPicture2 />
            </button>
          )}
          <button type="button" className={iconBtn} onClick={p.onFullscreen} aria-label={p.isFullscreen ? "Exit fullscreen (f)" : "Fullscreen (f)"}>
            {p.isFullscreen ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </div>
    </div>
  );
}
