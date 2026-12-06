import { VideoUploadForm } from "@/components/admin/VideoUploadForm";
import { PageHeading } from "@/components/layout/PageContainer";
import { config } from "@/lib/config";
import { listCategories } from "@/lib/database/categories";

export const metadata = { title: "Upload video" };

export default async function NewVideoPage() {
  const categories = await listCategories();
  return (
    <>
      <PageHeading title="Upload video" description="Add a video to the site. You can edit the details later." />
      <VideoUploadForm
        categories={categories}
        maxVideoBytes={config.maxVideoBytes}
        maxThumbnailBytes={config.maxThumbnailBytes}
        defaultCreator={config.defaultCreator}
      />
    </>
  );
}
