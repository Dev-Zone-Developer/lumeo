import { notFound } from "next/navigation";
import { VideoEditForm } from "@/components/admin/VideoEditForm";
import { PageHeading } from "@/components/layout/PageContainer";
import { config } from "@/lib/config";
import { listCategories } from "@/lib/database/categories";
import { getPublicVideo } from "@/lib/database/videos";

export const metadata = { title: "Edit video" };

export default async function EditVideoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [video, categories] = await Promise.all([getPublicVideo(id, true), listCategories()]);
  if (!video) notFound();
  return (
    <>
      <PageHeading title="Edit video" description={video.title} />
      <VideoEditForm key={video.updatedAt} video={video} categories={categories} defaultCreator={config.defaultCreator} maxThumbnailBytes={config.maxThumbnailBytes} />
    </>
  );
}
