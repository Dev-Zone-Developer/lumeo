"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageContainer } from "@/components/layout/PageContainer";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <PageContainer narrow>
      <EmptyState icon={TriangleAlert} title="This page didn't load" description="Something went wrong on our side. Try again in a moment." action={<Button onClick={reset}>Try again</Button>} />
    </PageContainer>
  );
}
