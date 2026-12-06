import { PageLoader } from "@/components/ui/PageLoader";

export default function Loading() {
  return (
    <div className="mx-auto max-w-[1760px] px-4 py-6 sm:px-6">
      <PageLoader />
    </div>
  );
}
