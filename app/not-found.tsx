import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl items-center px-4">
      <EmptyState
        className="w-full"
        icon={Compass}
        title="We can't find that page"
        description="The link may be broken, or the video may have been removed or unpublished."
        action={<Button asChild><Link href="/">Go to Home</Link></Button>}
      />
    </div>
  );
}
