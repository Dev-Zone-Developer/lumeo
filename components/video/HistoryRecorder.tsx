"use client";

import { useEffect } from "react";
import { addToHistory } from "@/lib/client/history";
import type { PublicVideo } from "@/lib/types";

/** Adds the video to this browser's local watch history. Renders nothing. */
export function HistoryRecorder({ video }: { video: PublicVideo }) {
  useEffect(() => {
    addToHistory(video);
  }, [video]);
  return null;
}
