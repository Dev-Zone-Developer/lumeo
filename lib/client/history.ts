"use client";

import { createLocalStore } from "./store";
import type { PublicVideo } from "@/lib/types";

export interface HistoryEntry {
  id: string;
  title: string;
  creator: string;
  category: string;
  duration: number;
  thumbnailUrl: string | null;
  watchedAt: number;
}

const MAX = 200;
const EMPTY: HistoryEntry[] = [];

const store = createLocalStore<HistoryEntry[]>("history:v1", EMPTY, (raw) =>
  Array.isArray(raw)
    ? raw
        .filter((e): e is HistoryEntry => !!e && typeof e.id === "string" && typeof e.watchedAt === "number")
        .slice(0, MAX)
    : EMPTY,
);

export const useHistory = store.useValue;

export function addToHistory(v: PublicVideo) {
  const entry: HistoryEntry = {
    id: v.id,
    title: v.title,
    creator: v.creator,
    category: v.category,
    duration: v.duration,
    thumbnailUrl: v.thumbnailUrl,
    watchedAt: Date.now(),
  };
  store.write([entry, ...store.read().filter((e) => e.id !== v.id)].slice(0, MAX));
}

export function removeFromHistory(id: string) {
  store.write(store.read().filter((e) => e.id !== id));
}

export function removeManyFromHistory(ids: string[]) {
  const drop = new Set(ids);
  store.write(store.read().filter((e) => !drop.has(e.id)));
}

export function clearHistory() {
  store.write(EMPTY);
}
