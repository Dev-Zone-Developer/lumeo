import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="flex h-[calc(100dvh-8.5rem)] items-center justify-center p-3 lg:h-[calc(100dvh-3.5rem)]">
      <Skeleton className="h-full w-full rounded-2xl sm:aspect-[9/16] sm:w-auto" />
    </div>
  );
}
