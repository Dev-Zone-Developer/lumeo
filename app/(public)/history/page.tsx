import type { Metadata } from "next";
import { PageContainer, PageHeading } from "@/components/layout/PageContainer";
import { HistoryList } from "@/components/video/HistoryList";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage() {
  return (
    <PageContainer narrow>
      <PageHeading title="Watch history" description="Saved in this browser only. It is never sent to the server." />
      <HistoryList />
    </PageContainer>
  );
}
