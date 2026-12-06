"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, FileVideo, ImagePlus, Loader2, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils/cn";
import { formatBytes, formatDuration } from "@/lib/utils/format";
import { VideoFields, type FieldValues } from "./VideoFields";

const VIDEO_EXT = ["mp4", "webm", "mov"];
const IMAGE_EXT = ["jpg", "jpeg", "png", "webp"];
const ext = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

const EMPTY: FieldValues = { title: "", description: "", creator: "", category: "", tags: "", type: "regular", status: "published", featured: false };

interface Probe {
  duration: number;
  portrait: boolean;
  thumb: Blob | null;
}

/** Reads duration and grabs a frame in the browser, so no ffmpeg is needed on the server. */
function probeVideo(file: File): Promise<Probe> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    v.playsInline = true;
    const finish = (p: Probe) => {
      URL.revokeObjectURL(url);
      v.removeAttribute("src");
      v.load();
      resolve(p);
    };
    const fallback = { duration: 0, portrait: false, thumb: null };
    const timer = setTimeout(() => finish(fallback), 10000);
    v.onerror = () => {
      clearTimeout(timer);
      finish(fallback);
    };
    v.onloadedmetadata = () => {
      const duration = Number.isFinite(v.duration) ? v.duration : 0;
      const portrait = v.videoHeight > v.videoWidth * 1.2;
      v.onseeked = () => {
        clearTimeout(timer);
        try {
          const scale = Math.min(1, 1280 / (v.videoWidth || 1280));
          const c = document.createElement("canvas");
          c.width = Math.max(2, Math.round(v.videoWidth * scale));
          c.height = Math.max(2, Math.round(v.videoHeight * scale));
          c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
          c.toBlob((blob) => finish({ duration, portrait, thumb: blob }), "image/webp", 0.82);
        } catch {
          finish({ duration, portrait, thumb: null });
        }
      };
      v.currentTime = Math.min(1, duration * 0.1) || 0.01;
    };
    v.src = url;
  });
}

export function VideoUploadForm({
  categories,
  maxVideoBytes,
  maxThumbnailBytes,
  defaultCreator,
}: {
  categories: Category[];
  maxVideoBytes: number;
  maxThumbnailBytes: number;
  defaultCreator: string;
}) {
  const [values, setValues] = useState<FieldValues>(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [probe, setProbe] = useState<Probe | null>(null);
  const [customThumb, setCustomThumb] = useState<File | null>(null);
  const [customUrl, setCustomUrl] = useState<string | null>(null);
  const [autoUrl, setAutoUrl] = useState<string | null>(null);
  const urls = useRef<{ custom: string | null; auto: string | null }>({ custom: null, auto: null });
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"idle" | "uploading" | "saving" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<string | null>(null);
  const xhr = useRef<XMLHttpRequest | null>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const thumbInput = useRef<HTMLInputElement>(null);
  const busy = phase === "uploading" || phase === "saving";

  const patch = useCallback((p: Partial<FieldValues>) => setValues((v) => ({ ...v, ...p })), []);

  // Object URLs are created and revoked in handlers (tracked in a ref), never synced through effects.
  function setBlobUrl(slot: "custom" | "auto", blob: Blob | null) {
    const old = urls.current[slot];
    if (old) URL.revokeObjectURL(old);
    const next = blob ? URL.createObjectURL(blob) : null;
    urls.current[slot] = next;
    if (slot === "custom") setCustomUrl(next);
    else setAutoUrl(next);
  }
  useEffect(() => {
    const held = urls.current;
    return () => Object.values(held).forEach((u) => u && URL.revokeObjectURL(u));
  }, []);
  const preview = customUrl ?? autoUrl;

  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  async function chooseVideo(f: File | undefined | null) {
    if (!f) return;
    setError(null);
    if (!VIDEO_EXT.includes(ext(f.name))) return setError("That format isn't supported. Choose an MP4, WebM or MOV video.");
    if (f.size > maxVideoBytes) return setError(`That file is ${formatBytes(f.size)}. The maximum is ${formatBytes(maxVideoBytes)}.`);
    setFile(f);
    setProbe(null);
    setBlobUrl("auto", null);
    setValues((v) => ({ ...v, title: v.title || f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() }));
    const p = await probeVideo(f);
    setProbe(p);
    setBlobUrl("auto", p.thumb);
    if (p.portrait) setValues((v) => (v.type === "regular" ? { ...v, type: "short" } : v));
  }

  function chooseThumb(f: File | undefined | null) {
    if (!f) return;
    setError(null);
    if (!IMAGE_EXT.includes(ext(f.name))) return setError("Thumbnails must be JPG, PNG or WebP images.");
    if (f.size > maxThumbnailBytes) return setError(`The thumbnail is ${formatBytes(f.size)}. The maximum is ${formatBytes(maxThumbnailBytes)}.`);
    setCustomThumb(f);
    setBlobUrl("custom", f);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!file) return setError("Choose a video file to upload.");
    if (!values.title.trim()) return setError("Add a title.");
    if (!values.category) return setError("Choose a category.");

    // Text fields go first so the server can validate them before the large file finishes streaming.
    const fd = new FormData();
    fd.append("title", values.title);
    fd.append("description", values.description);
    fd.append("creator", values.creator);
    fd.append("category", values.category);
    fd.append("tags", values.tags);
    fd.append("type", values.type);
    fd.append("status", values.status);
    fd.append("featured", String(values.featured));
    fd.append("duration", String(Math.round(probe?.duration ?? 0)));
    fd.append("video", file, file.name);
    if (customThumb) fd.append("thumbnail", customThumb, customThumb.name);
    else if (probe?.thumb) fd.append("thumbnail", probe.thumb, "thumbnail.webp");

    const req = new XMLHttpRequest();
    xhr.current = req;
    setPhase("uploading");
    setProgress(0);
    req.open("POST", "/api/upload");
    req.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100));
    };
    req.upload.onload = () => setPhase("saving");
    req.onload = () => {
      let data: { error?: string; video?: { id: string } } = {};
      try {
        data = JSON.parse(req.responseText);
      } catch {
        /* non-JSON response (proxy error) */
      }
      if (req.status >= 200 && req.status < 300 && data.video) {
        setDoneId(data.video.id);
        setPhase("done");
      } else {
        setPhase("idle");
        setError(
          data.error ||
            (req.status === 413
              ? "The server rejected the file as too large. Check MAX_VIDEO_UPLOAD_MB and the Nginx client_max_body_size setting."
              : req.status === 401
                ? "Your session expired. Sign in again."
                : "The upload failed. Try again."),
        );
      }
    };
    req.onerror = () => {
      setPhase("idle");
      setError("The connection was interrupted. Check your network and try again.");
    };
    req.onabort = () => {
      setPhase("idle");
      setProgress(0);
    };
    req.send(fd);
  }

  function reset() {
    setValues(EMPTY);
    setFile(null);
    setProbe(null);
    setCustomThumb(null);
    setBlobUrl("auto", null);
    setBlobUrl("custom", null);
    setPhase("idle");
    setProgress(0);
    setDoneId(null);
    setError(null);
  }

  if (phase === "done" && doneId) {
    return (
      <div role="status" className="flex flex-col items-center rounded-2xl border bg-card px-6 py-14 text-center">
        <CheckCircle2 className="mb-3 size-11 text-success" />
        <h2 className="text-lg font-semibold">{values.status === "published" ? "Video published" : "Draft saved"}</h2>
        <p className="mt-1 text-sm text-muted-foreground">“{values.title}” is uploaded and ready.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link href={`/watch/${doneId}`}>Watch video</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/admin/videos">Manage videos</Link>
          </Button>
          <Button variant="secondary" onClick={reset}>
            Upload another
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]" noValidate>
      <div className="space-y-6 rounded-2xl border bg-card p-5 sm:p-6">
        <VideoFields values={values} onChange={patch} categories={categories} defaultCreator={defaultCreator} disabled={busy} />
      </div>

      <div className="space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (!busy) void chooseVideo(e.dataTransfer.files?.[0]);
          }}
          className={cn("rounded-2xl border-2 border-dashed bg-card p-5 text-center transition-colors", drag ? "border-primary bg-accent" : "border-input")}
        >
          <input
            ref={videoInput}
            type="file"
            accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime"
            className="sr-only"
            onChange={(e) => void chooseVideo(e.target.files?.[0])}
            aria-label="Video file"
            disabled={busy}
          />
          {file ? (
            <div className="flex items-start gap-3 text-left">
              <FileVideo className="mt-0.5 size-8 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" title={file.name}>
                  {file.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatBytes(file.size)}
                  {probe && probe.duration > 0 ? `, ${formatDuration(probe.duration)}` : ""}
                </p>
              </div>
              {!busy && (
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => {
                    setFile(null);
                    setProbe(null);
                    setCustomThumb(null);
                    setBlobUrl("auto", null);
                    setBlobUrl("custom", null);
                  }} aria-label="Remove video">
                  <X />
                </Button>
              )}
            </div>
          ) : (
            <>
              <UploadCloud className="mx-auto size-9 text-muted-foreground" />
              <p className="mt-2 text-sm font-medium">Drag a video here</p>
              <p className="mt-0.5 text-xs text-muted-foreground">MP4, WebM or MOV, up to {formatBytes(maxVideoBytes)}</p>
              <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => videoInput.current?.click()}>
                Browse files
              </Button>
            </>
          )}
        </div>

        <div className="rounded-2xl border bg-card p-4">
          <p className="mb-2 text-sm font-medium">Thumbnail</p>
          <div className="relative aspect-video overflow-hidden rounded-xl bg-muted">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Thumbnail preview" className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center px-4 text-center text-xs text-muted-foreground">
                {file && !probe ? "Capturing a frame…" : "A frame from your video is used automatically, or choose an image."}
              </div>
            )}
          </div>
          <input ref={thumbInput} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => chooseThumb(e.target.files?.[0])} aria-label="Thumbnail image" disabled={busy} />
          <div className="mt-3 flex gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => thumbInput.current?.click()} disabled={busy}>
              <ImagePlus /> {customThumb ? "Change image" : "Choose image"}
            </Button>
            {customThumb && (
              <Button type="button" variant="ghost" size="sm" onClick={() => {
                  setCustomThumb(null);
                  setBlobUrl("custom", null);
                }}
                disabled={busy}
              >
                Use video frame
              </Button>
            )}
          </div>
        </div>

        {busy && (
          <div role="status" aria-live="polite" className="rounded-2xl border bg-card p-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium">{phase === "saving" ? "Saving video" : "Uploading"}</span>
              <span className="tabular-nums text-muted-foreground">{phase === "saving" ? "" : `${progress}%`}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <div className={cn("h-full rounded-full bg-primary transition-[width]", phase === "saving" && "animate-pulse")} style={{ width: phase === "saving" ? "100%" : `${progress}%` }} />
            </div>
            {phase === "uploading" && (
              <Button type="button" variant="ghost" size="sm" className="mt-3" onClick={() => xhr.current?.abort()}>
                Cancel upload
              </Button>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? (
            <>
              <Loader2 className="animate-spin" /> {phase === "saving" ? "Saving" : "Uploading"}
            </>
          ) : values.status === "published" ? (
            "Upload and publish"
          ) : (
            "Upload as draft"
          )}
        </Button>
      </div>
    </form>
  );
}
