import { z } from "zod";
import { FEEDBACK_CATEGORIES } from "@/lib/types";

/** Removes control characters and normalises whitespace. React escapes output; this keeps stored data clean. */
export function sanitizeText(input: string, { multiline = false }: { multiline?: boolean } = {}): string {
  let s = input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  s = multiline ? s.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n") : s.replace(/\s+/g, " ");
  return s.trim();
}

const text = (max: number, opts?: { multiline?: boolean }) =>
  z.string().transform((s) => sanitizeText(s, opts)).pipe(z.string().max(max));

const bool = z
  .union([z.boolean(), z.string()])
  .transform((v) => v === true || v === "true" || v === "on" || v === "1");

const tags = z
  .union([z.array(z.string()), z.string()])
  .transform((v) => (Array.isArray(v) ? v : v.split(",")))
  .transform((arr) =>
    Array.from(new Set(arr.map((t) => sanitizeText(t).toLowerCase()).filter((t) => t.length > 0 && t.length <= 30))).slice(0, 15),
  );

const titleField = text(120).pipe(z.string().min(1, "Title is required"));
const categoryField = z.string().regex(/^[a-z0-9-]{1,40}$/, "Choose a category");

export const videoMetaSchema = z.object({
  title: titleField,
  description: text(5000, { multiline: true }).default(""),
  creator: text(60).default(""),
  category: categoryField,
  tags: tags.default([]),
  type: z.enum(["regular", "short"]).default("regular"),
  status: z.enum(["published", "draft"]).default("published"),
  featured: bool.default(false),
  duration: z.coerce.number().min(0).max(60 * 60 * 24).default(0),
});
export type VideoMetaInput = z.infer<typeof videoMetaSchema>;

// Separate (default-free) schema so a partial update never overwrites untouched fields.
export const videoPatchSchema = z.object({
  title: titleField.optional(),
  description: text(5000, { multiline: true }).optional(),
  creator: text(60).optional(),
  category: categoryField.optional(),
  tags: tags.optional(),
  type: z.enum(["regular", "short"]).optional(),
  status: z.enum(["published", "draft"]).optional(),
  featured: bool.optional(),
});
export type VideoPatchInput = z.infer<typeof videoPatchSchema>;

export const feedbackSchema = z.object({
  name: text(80).default(""),
  email: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.union([z.literal(""), z.email("Enter a valid email address").max(120)]))
    .default(""),
  category: z.enum(FEEDBACK_CATEGORIES.map((c) => c.value) as [string, ...string[]]),
  message: text(2000, { multiline: true }).pipe(z.string().min(10, "Tell us a bit more (at least 10 characters)")),
  website: z.string().optional(), // honeypot
});

export const loginSchema = z.object({
  username: z.string().min(1).max(200),
  password: z.string().min(1).max(500),
});
