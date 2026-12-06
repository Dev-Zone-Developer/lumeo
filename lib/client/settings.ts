"use client";

import { createLocalStore } from "./store";

export type QualityPref = "auto" | "1080p" | "720p" | "480p";
export interface Settings {
  autoplay: boolean;
  volume: number; // 0..1
  quality: QualityPref;
}

export const DEFAULT_SETTINGS: Settings = { autoplay: true, volume: 1, quality: "auto" };

const store = createLocalStore<Settings>("settings:v1", DEFAULT_SETTINGS, (raw) => {
  const r = (raw ?? {}) as Partial<Settings>;
  return {
    autoplay: typeof r.autoplay === "boolean" ? r.autoplay : DEFAULT_SETTINGS.autoplay,
    volume: typeof r.volume === "number" && r.volume >= 0 && r.volume <= 1 ? r.volume : DEFAULT_SETTINGS.volume,
    quality: ["auto", "1080p", "720p", "480p"].includes(r.quality as string) ? (r.quality as QualityPref) : "auto",
  };
});

export const useSettings = store.useValue;
export const readSettings = store.read;
export function updateSettings(patch: Partial<Settings>) {
  store.write({ ...store.read(), ...patch });
}
