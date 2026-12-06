import { Film } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { categoryLabel } from "@/components/video/VideoCard";
import type { PublicVideo } from "@/lib/types";
import { formatDate, formatDuration } from "@/lib/utils/format";
import { VideoActions } from "./VideoActions";

function Thumb({ v }: { v: PublicVideo }) {
  return (
    <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-lg bg-muted">
      {v.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={v.thumbnailUrl} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground/60">
          <Film className="size-5" />
        </div>
      )}
      {v.duration > 0 && <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 text-[10px] tabular-nums text-white">{formatDuration(v.duration)}</span>}
    </div>
  );
}

const status = (v: PublicVideo) => (
  <Badge variant={v.status === "published" ? "success" : "warning"}>{v.status === "published" ? "Published" : "Draft"}</Badge>
);
const type = (v: PublicVideo) => (v.type === "short" ? "Short" : "Regular");

export function VideoTable({ videos }: { videos: PublicVideo[] }) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border bg-card md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50 text-muted-foreground">
            <tr>
              {["Thumbnail", "Title", "Category", "Type", "Visibility", "Views", "Uploaded", "Actions"].map((h) => (
                <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {videos.map((v) => (
              <tr key={v.id} className="align-middle">
                <td className="px-4 py-3">
                  <Thumb v={v} />
                </td>
                <td className="max-w-xs px-4 py-3">
                  <p className="line-clamp-2 font-medium">{v.title}</p>
                  {v.featured && <Badge variant="accent" className="mt-1">Featured</Badge>}
                </td>
                <td className="whitespace-nowrap px-4 py-3">{categoryLabel(v.category)}</td>
                <td className="px-4 py-3">{type(v)}</td>
                <td className="px-4 py-3">{status(v)}</td>
                <td className="px-4 py-3 tabular-nums">{v.views.toLocaleString("en")}</td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(v.createdAt)}</td>
                <td className="px-4 py-3">
                  <VideoActions video={v} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {videos.map((v) => (
          <li key={v.id} className="rounded-2xl border bg-card p-3">
            <div className="flex gap-3">
              <Thumb v={v} />
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm font-medium">{v.title}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {status(v)}
                  <Badge>{type(v)}</Badge>
                </div>
              </div>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div>
                <dt className="text-muted-foreground">Category</dt>
                <dd className="font-medium">{categoryLabel(v.category)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Views</dt>
                <dd className="font-medium tabular-nums">{v.views.toLocaleString("en")}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Uploaded</dt>
                <dd className="font-medium">{formatDate(v.createdAt)}</dd>
              </div>
            </dl>
            <div className="mt-2 border-t pt-2">
              <VideoActions video={v} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
