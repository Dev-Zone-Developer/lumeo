import "server-only";
import { getDb } from "./connection";
import { allDocs, getDocOrNull, createDoc, updateDoc, ConflictError } from "./helpers";

interface DailyViews {
  _id: string; // views:YYYY-MM-DD
  date: string;
  views: number;
}

const day = (d = new Date()) => d.toISOString().slice(0, 10);

/** Adds one view to today's aggregate document. Stores counts only, never visitor data. */
export async function recordView(): Promise<void> {
  const db = await getDb("analytics");
  const id = `views:${day()}`;
  const existing = await getDocOrNull<DailyViews>(db, id);
  if (existing) {
    await updateDoc<DailyViews>(db, id, (cur) => ({ views: cur.views + 1 }));
    return;
  }
  try {
    await createDoc<DailyViews>(db, { _id: id, date: day(), views: 1 });
  } catch (e) {
    if (e instanceof ConflictError) await updateDoc<DailyViews>(db, id, (cur) => ({ views: cur.views + 1 }));
    else throw e;
  }
}

export async function getRecentViews(days = 7): Promise<{ date: string; views: number }[]> {
  const db = await getDb("analytics");
  const out: { date: string; views: number }[] = [];
  const docs = await allDocs<DailyViews>(db, { startkey: "views:", endkey: "views:\ufff0" });
  const map = new Map(docs.map((d) => [d.date, d.views]));
  for (let i = days - 1; i >= 0; i--) {
    const d = day(new Date(Date.now() - i * 86400000));
    out.push({ date: d, views: map.get(d) ?? 0 });
  }
  return out;
}
