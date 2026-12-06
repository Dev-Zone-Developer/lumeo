import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { PageContainer, PageHeading } from "@/components/layout/PageContainer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Earn Money" };

const STEPS = [
  { title: "Publish videos", body: "Share original videos and Shorts in the categories viewers browse most." },
  { title: "Build an audience", body: "Views are counted once per viewer, so the numbers reflect real watching." },
  { title: "Share in the revenue", body: "Once monetization opens, eligible creators would receive a share of the revenue their videos generate." },
];

const ELIGIBILITY = [
  "You own or have permission to use everything in your videos.",
  "Your videos follow the community rules, with no spam, hate or misleading content.",
  "You have published a minimum number of videos and reached a minimum number of views.",
  "You are old enough to enter a payment agreement where you live.",
];

export default function EarnMoneyPage() {
  return (
    <PageContainer narrow>
      <PageHeading title={`Earn money on ${SITE_NAME}`} description="How creators could earn from their videos here." />

      <div className="mb-6 flex items-start gap-3 rounded-2xl bg-accent p-4 text-sm text-accent-foreground">
        <Badge variant="warning" className="mt-0.5 shrink-0">
          Not live yet
        </Badge>
        <p>Monetization is still being planned. Nothing on this page is active: there are no earnings, balances or payouts today.</p>
      </div>

      <section aria-labelledby="how" className="mb-8">
        <h2 id="how" className="mb-4 text-lg font-semibold">
          How it would work
        </h2>
        <ol className="space-y-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-2xl border bg-card p-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">{i + 1}</span>
              <div>
                <h3 className="font-medium">{s.title}</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="eligibility" className="mb-8">
        <h2 id="eligibility" className="mb-1 text-lg font-semibold">
          Proposed eligibility
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">These requirements are a draft and may change before launch.</p>
        <ul className="space-y-2.5 rounded-2xl border bg-card p-5">
          {ELIGIBILITY.map((e) => (
            <li key={e} className="flex gap-3 text-sm">
              <Check className="mt-0.5 size-4 shrink-0 text-success" />
              {e}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="soon" className="rounded-2xl border border-dashed p-6 text-center">
        <Badge variant="accent">Coming soon</Badge>
        <h2 id="soon" className="mt-3 text-lg font-semibold">
          Creator payouts
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
          Applications, earnings reports and payment settings are not available yet. Tell us what you would want from them.
        </p>
        <Button asChild variant="secondary" className="mt-4">
          <Link href="/feedback">Send feedback</Link>
        </Button>
      </section>
    </PageContainer>
  );
}
