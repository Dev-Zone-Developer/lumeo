"use client";

import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

export interface FieldValues {
  title: string;
  description: string;
  creator: string;
  category: string;
  tags: string;
  type: "regular" | "short";
  status: "published" | "draft";
  featured: boolean;
}

function Segmented<T extends string>({ label, value, options, onChange, name }: { label: string; name: string; value: T; options: { value: T; label: string; hint?: string }[]; onChange: (v: T) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "cursor-pointer rounded-xl border px-3.5 py-2.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              value === o.value ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted",
            )}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            <span className="block font-medium">{o.label}</span>
            {o.hint && <span className="block text-xs opacity-75">{o.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function VideoFields({
  values,
  onChange,
  categories,
  defaultCreator,
  disabled,
}: {
  values: FieldValues;
  onChange: (patch: Partial<FieldValues>) => void;
  categories: Category[];
  defaultCreator: string;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={values.title} onChange={(e) => onChange({ title: e.target.value })} maxLength={120} required disabled={disabled} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" value={values.description} onChange={(e) => onChange({ description: e.target.value })} maxLength={5000} rows={5} disabled={disabled} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <Select id="category" value={values.category} onChange={(e) => onChange({ category: e.target.value })} required disabled={disabled}>
            <option value="" disabled>
              Choose a category
            </option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="creator">Creator name</Label>
          <Input id="creator" value={values.creator} onChange={(e) => onChange({ creator: e.target.value })} maxLength={60} placeholder={defaultCreator} disabled={disabled} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="tags">Tags</Label>
        <Input id="tags" value={values.tags} onChange={(e) => onChange({ tags: e.target.value })} placeholder="Separate with commas, for example: tutorial, react" disabled={disabled} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Segmented
          label="Video type"
          name="type"
          value={values.type}
          onChange={(type) => onChange({ type })}
          options={[
            { value: "regular", label: "Regular video", hint: "Landscape, shown on Home" },
            { value: "short", label: "Short video", hint: "Vertical, shown in Shorts" },
          ]}
        />
        <Segmented
          label="Visibility"
          name="status"
          value={values.status}
          onChange={(status) => onChange({ status })}
          options={[
            { value: "published", label: "Published", hint: "Visible to everyone" },
            { value: "draft", label: "Draft", hint: "Only you can see it" },
          ]}
        />
      </div>
      <div className="flex items-center justify-between gap-4 rounded-xl border p-3.5">
        <div>
          <Label htmlFor="featured">Featured video</Label>
          <p className="mt-0.5 text-xs text-muted-foreground">Featured regular videos appear at the top of Home.</p>
        </div>
        <Switch id="featured" checked={values.featured} onCheckedChange={(featured) => onChange({ featured })} disabled={disabled} />
      </div>
    </div>
  );
}
