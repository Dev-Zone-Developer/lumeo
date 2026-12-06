// Types and constants that are safe to import from both server and client code.

export type VideoType = "regular" | "short";
export type VideoStatus = "published" | "draft";
export type SortMode = "newest" | "popular" | "trending";

/** What the browser is allowed to know about a video. Never contains filesystem paths. */
export interface PublicVideo {
  id: string;
  title: string;
  description: string;
  creator: string;
  category: string;
  tags: string[];
  type: VideoType;
  status: VideoStatus;
  featured: boolean;
  views: number;
  duration: number;
  createdAt: string;
  updatedAt: string;
  streamUrl: string;
  thumbnailUrl: string | null;
  trending: boolean;
}

export interface Category {
  slug: string;
  name: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
}

export const DEFAULT_CATEGORIES: (Category & { order: number })[] = [
  { slug: "entertainment", name: "Entertainment", order: 1 },
  { slug: "technology", name: "Technology", order: 2 },
  { slug: "education", name: "Education", order: 3 },
  { slug: "news", name: "News", order: 4 },
  { slug: "gaming", name: "Gaming", order: 5 },
  { slug: "lifestyle", name: "Lifestyle", order: 6 },
  { slug: "sports", name: "Sports", order: 7 },
  { slug: "other", name: "Other", order: 8 },
];

export const FEEDBACK_CATEGORIES = [
  { value: "general", label: "General feedback" },
  { value: "bug", label: "Something is broken" },
  { value: "feature", label: "Feature request" },
  { value: "content", label: "Content or video" },
  { value: "other", label: "Other" },
] as const;
