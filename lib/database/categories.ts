import "server-only";
import { getDb } from "./connection";
import { allDocs, type Doc } from "./helpers";
import type { Category } from "@/lib/types";

interface CategoryDoc extends Category {
  order: number;
}

export async function listCategories(): Promise<Category[]> {
  const db = await getDb("categories");
  const docs = await allDocs<CategoryDoc>(db);
  return docs
    .sort((a: Doc<CategoryDoc>, b: Doc<CategoryDoc>) => a.order - b.order)
    .map(({ slug, name }) => ({ slug, name }));
}

export async function isValidCategory(slug: string): Promise<boolean> {
  return (await listCategories()).some((c) => c.slug === slug);
}

export async function countCategories(): Promise<number> {
  return (await listCategories()).length;
}
