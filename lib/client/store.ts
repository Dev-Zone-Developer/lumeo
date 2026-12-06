"use client";

import { useSyncExternalStore } from "react";

/**
 * Tiny localStorage-backed store for useSyncExternalStore. Snapshots are cached per raw string so
 * React gets a stable reference until the stored value actually changes.
 */
export function createLocalStore<T>(key: string, fallback: T, parse: (raw: unknown) => T) {
  const event = `lumeo:${key}`;
  let cacheRaw: string | null | undefined;
  let cacheValue: T = fallback;

  function read(): T {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      return fallback;
    }
    if (raw === cacheRaw) return cacheValue;
    cacheRaw = raw;
    try {
      cacheValue = raw ? parse(JSON.parse(raw)) : fallback;
    } catch {
      cacheValue = fallback;
    }
    return cacheValue;
  }

  function write(value: T) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or disabled */
    }
    window.dispatchEvent(new Event(event));
  }

  function subscribe(cb: () => void) {
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) cb();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(event, cb);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(event, cb);
    };
  }

  function useValue(): T {
    return useSyncExternalStore(subscribe, read, () => fallback);
  }

  return { read, write, useValue };
}
