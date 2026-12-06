import type { Metadata } from "next";
import { PageContainer, PageHeading } from "@/components/layout/PageContainer";
import { SettingsForm } from "@/components/video/SettingsForm";

export const metadata: Metadata = { title: "Settings" };

const SHORTCUTS: [string, string][] = [
  ["Space or K", "Play / pause"],
  ["Left / Right", "Back / forward 5 seconds"],
  ["J / L", "Back / forward 10 seconds"],
  ["Up / Down", "Volume"],
  ["M", "Mute"],
  ["F", "Fullscreen"],
  ["P", "Picture in picture"],
  ["< / >", "Slower / faster"],
  ["0 to 9", "Jump to 0% to 90%"],
];

export default function SettingsPage() {
  return (
    <PageContainer narrow>
      <PageHeading title="Settings" description="Saved in this browser. They apply to this device only." />
      <SettingsForm />
      <section className="mt-8" aria-labelledby="shortcuts">
        <h2 id="shortcuts" className="mb-3 text-base font-semibold">
          Player keyboard shortcuts
        </h2>
        <dl className="grid gap-x-6 gap-y-2 rounded-2xl border bg-card p-5 text-sm sm:grid-cols-2">
          {SHORTCUTS.map(([keys, action]) => (
            <div key={keys} className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">{action}</dt>
              <dd className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{keys}</dd>
            </div>
          ))}
        </dl>
      </section>
    </PageContainer>
  );
}
