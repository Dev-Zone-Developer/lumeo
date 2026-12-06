import type { Metadata } from "next";
import { PageContainer, PageHeading } from "@/components/layout/PageContainer";
import { FeedbackForm } from "@/components/video/FeedbackForm";

export const metadata: Metadata = { title: "Send feedback" };

export default function FeedbackPage() {
  return (
    <PageContainer narrow>
      <PageHeading title="Send feedback" description="Report a problem or tell us what to improve." />
      <FeedbackForm />
    </PageContainer>
  );
}
