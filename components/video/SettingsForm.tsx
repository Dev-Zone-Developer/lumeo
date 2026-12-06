"use client";

import { useTheme } from "next-themes";
import { useState, useSyncExternalStore } from "react";
import { Laptop, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { clearHistory, useHistory } from "@/lib/client/history";
import { updateSettings, useSettings, type QualityPref } from "@/lib/client/settings";
import { cn } from "@/lib/utils/cn";

const subscribe = () => () => {};

function Row({ title, description, children, htmlFor }: { title: string; description?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="max-w-md">
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {title}
        </label>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Laptop },
] as const;

export function SettingsForm() {
  const { theme, setTheme } = useTheme();
  const settings = useSettings();
  const history = useHistory();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const [confirm, setConfirm] = useState(false);
  const [cleared, setCleared] = useState(false);

  return (
    <div className="divide-y rounded-2xl border bg-card px-5">
      <Row title="Theme" description="Dark is the default.">
        <div role="radiogroup" aria-label="Theme" className="inline-flex rounded-xl bg-muted p-1">
          {THEMES.map(({ value, label, icon: Icon }) => {
            const on = mounted && theme === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setTheme(value)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors",
                  on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" /> {label}
              </button>
            );
          })}
        </div>
      </Row>

      <Row title="Autoplay" description="Start playing as soon as a video page opens." htmlFor="autoplay">
        <Switch id="autoplay" checked={settings.autoplay} onCheckedChange={(v) => updateSettings({ autoplay: v })} />
      </Row>

      <Row title="Default volume" description="Where the volume starts when a video opens." htmlFor="volume">
        <div className="flex items-center gap-3">
          <input
            id="volume"
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(settings.volume * 100)}
            onChange={(e) => updateSettings({ volume: Number(e.target.value) / 100 })}
            className="h-2 w-40 cursor-pointer accent-[var(--primary)]"
            aria-valuetext={`${Math.round(settings.volume * 100)} percent`}
          />
          <span className="w-10 text-right text-sm tabular-nums text-muted-foreground">{Math.round(settings.volume * 100)}%</span>
        </div>
      </Row>

      <Row
        title="Preferred video quality"
        description="Saved now, applied when multiple quality versions are available. Every video currently plays at its original quality (coming soon)."
        htmlFor="quality"
      >
        <Select id="quality" className="w-40" value={settings.quality} onChange={(e) => updateSettings({ quality: e.target.value as QualityPref })}>
          <option value="auto">Auto</option>
          <option value="1080p">1080p</option>
          <option value="720p">720p</option>
          <option value="480p">480p</option>
        </Select>
      </Row>

      <Row
        title="Viewing history"
        description={mounted ? (history.length ? `${history.length} video${history.length === 1 ? "" : "s"} saved on this device.` : "Nothing saved on this device.") : undefined}
      >
        <div className="flex items-center gap-3">
          {cleared && <span className="text-sm text-success">History cleared</span>}
          <Button variant="outline" onClick={() => setConfirm(true)} disabled={mounted && history.length === 0}>
            Clear viewing history
          </Button>
        </div>
      </Row>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogTitle>Clear all watch history?</DialogTitle>
          <DialogDescription>This removes every video from your history on this device.</DialogDescription>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                clearHistory();
                setConfirm(false);
                setCleared(true);
              }}
            >
              Clear history
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
