"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, ExternalLink, Loader2, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PublicVideo } from "@/lib/types";
import { DeleteConfirmation } from "./DeleteConfirmation";

export function VideoActions({ video }: { video: PublicVideo }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const published = video.status === "published";

  async function toggle() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/videos/${video.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: published ? "draft" : "published" }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) setError("Couldn't change visibility");
    else router.refresh();
  }

  async function remove(): Promise<string | null> {
    const res = await fetch(`/api/videos/${video.id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return (await res?.json().catch(() => null))?.error ?? "Couldn't delete the video. Try again.";
    router.refresh();
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button asChild variant="ghost" size="icon-sm" title="View">
        <Link href={`/watch/${video.id}`} target="_blank" aria-label={`View ${video.title}`}>
          <ExternalLink />
        </Link>
      </Button>
      <Button asChild variant="ghost" size="icon-sm" title="Edit">
        <Link href={`/admin/videos/${video.id}/edit`} aria-label={`Edit ${video.title}`}>
          <Pencil />
        </Link>
      </Button>
      <Button variant="ghost" size="icon-sm" onClick={toggle} disabled={busy} title={published ? "Unpublish" : "Publish"} aria-label={published ? `Unpublish ${video.title}` : `Publish ${video.title}`}>
        {busy ? <Loader2 className="animate-spin" /> : published ? <EyeOff /> : <Eye />}
      </Button>
      <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" onClick={() => setOpen(true)} title="Delete" aria-label={`Delete ${video.title}`}>
        <Trash2 />
      </Button>
      {error && <span role="alert" className="text-xs text-destructive">{error}</span>}
      <DeleteConfirmation open={open} onOpenChange={setOpen} title={video.title} onConfirm={remove} />
    </div>
  );
}
