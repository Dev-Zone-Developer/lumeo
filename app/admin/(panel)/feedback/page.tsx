import { MessageSquareText } from "lucide-react";
import { PageHeading } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { listFeedback } from "@/lib/database/feedback";
import { FEEDBACK_CATEGORIES } from "@/lib/types";
import { formatDate } from "@/lib/utils/format";

export const metadata = { title: "Feedback" };

export default async function AdminFeedbackPage() {
  const items = await listFeedback(100);
  const label = (v: string) => FEEDBACK_CATEGORIES.find((c) => c.value === v)?.label ?? v;
  return (
    <>
      <PageHeading title="Feedback" description="Messages sent from the public feedback form." />
      {items.length === 0 ? (
        <EmptyState icon={MessageSquareText} title="No feedback yet" description="Messages from visitors will appear here." />
      ) : (
        <ul className="space-y-3">
          {items.map((f) => (
            <li key={f._id} className="rounded-2xl border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge variant="accent">{label(f.category)}</Badge>
                <span className="font-medium">{f.name || "Anonymous"}</span>
                {f.email && (
                  <a href={`mailto:${f.email}`} className="text-primary hover:underline">
                    {f.email}
                  </a>
                )}
                <span className="ml-auto text-xs text-muted-foreground">{formatDate(f.createdAt)}</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm">{f.message}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
