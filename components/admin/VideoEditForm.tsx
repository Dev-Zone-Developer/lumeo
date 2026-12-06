"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ImagePlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Category, PublicVideo } from "@/lib/types";
import { formatBytes } from "@/lib/utils/format";
import { VideoFields, type FieldValues } from "./VideoFields";

export function VideoEditForm({
  video,
  categories,
  defaultCreator,
  maxThumbnailBytes,
}: {
  video: PublicVideo;
  categories: Category[];
  defaultCreator: string;
  maxThumbnailBytes: number;
}) {
  const router = useRouter();
  const [values, setValues] = useState<FieldValues>({
    title: video.title,
    description: video.description,
    creator: video.creator === defaultCreator ? "" : video.creator,
    category: video.category,
    tags: video.tags.join(", "),
    type: video.type,
    status: video.status,
    featured: video.featured,
  });
  const [thumb, setThumb] = useState<File | null>(null);
  const [removeThumb, setRemoveThumb] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function setThumbFile(f: File | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = f ? URL.createObjectURL(f) : null;
    setPreview(previewRef.current);
    setThumb(f);
  }
  useEffect(() => () => void (previewRef.current && URL.revokeObjectURL(previewRef.current)), []);

  const shownThumb = preview ?? (removeThumb ? null : video.thumbnailUrl);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (!values.title.trim()) return setError("Add a title.");
    setBusy(true);
    const fd = new FormData();
    Object.entries({ ...values, featured: String(values.featured) }).forEach(([k, v]) => fd.append(k, v));
    if (thumb) fd.append("thumbnail", thumb, thumb.name);
    if (removeThumb && !thumb) fd.append("removeThumbnail", "true");
    try {
      const res = await fetch(`/api/videos/${video.id}`, { method: "PATCH", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't save changes. Try again.");
      setSaved(true);
      setThumbFile(null);
      setRemoveThumb(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save changes. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]" noValidate>
      <div className="rounded-2xl border bg-card p-5 sm:p-6">
        <VideoFields values={values} onChange={(p) => setValues((v) => ({ ...v, ...p }))} categories={categories} defaultCreator={defaultCreator} disabled={busy} />
      </div>
      <div className="space-y-5">
        <div className="rounded-2xl border bg-card p-4">
          <p className="mb-2 text-sm font-medium">Thumbnail</p>
          <div className="aspect-video overflow-hidden rounded-xl bg-muted">
            {shownThumb ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shownThumb} alt="Current thumbnail" className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center text-xs text-muted-foreground">No thumbnail</div>
            )}
          </div>
          <input
            ref={input}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label="Thumbnail image"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > maxThumbnailBytes) return setError(`The thumbnail is ${formatBytes(f.size)}. The maximum is ${formatBytes(maxThumbnailBytes)}.`);
              setError(null);
              setThumbFile(f);
              setRemoveThumb(false);
            }}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => input.current?.click()} disabled={busy}>
              <ImagePlus /> Replace image
            </Button>
            {(video.thumbnailUrl || thumb) && !removeThumb && (
              <Button type="button" variant="ghost" size="sm" onClick={() => (thumb ? setThumbFile(null) : setRemoveThumb(true))} disabled={busy}>
                {thumb ? "Discard" : "Remove"}
              </Button>
            )}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">The video file itself isn&apos;t re-uploaded when you edit details.</p>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {saved && (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-success/10 px-4 py-3 text-sm text-success">
            <CheckCircle2 className="size-4" /> Changes saved
          </p>
        )}
        <div className="flex gap-2">
          <Button type="submit" size="lg" className="flex-1" disabled={busy}>
            {busy ? (
              <>
                <Loader2 className="animate-spin" /> Saving
              </>
            ) : (
              "Save changes"
            )}
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href="/admin/videos">Back</Link>
          </Button>
        </div>
      </div>
    </form>
  );
}
