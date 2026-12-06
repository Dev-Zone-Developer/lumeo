import "server-only";
import { randomBytes } from "node:crypto";
import { getDb } from "./connection";
import { allDocs, createDoc, findDocs } from "./helpers";

export interface FeedbackDoc {
  _id: string;
  name: string;
  email: string;
  category: string;
  message: string;
  createdAt: string;
}

export async function createFeedback(input: Omit<FeedbackDoc, "_id" | "createdAt">) {
  const db = await getDb("feedback");
  const createdAt = new Date().toISOString();
  return createDoc<FeedbackDoc>(db, {
    ...input,
    _id: `fb-${createdAt}-${randomBytes(3).toString("hex")}`,
    createdAt,
  });
}

export async function listFeedback(limit = 50, skip = 0): Promise<FeedbackDoc[]> {
  const db = await getDb("feedback");
  // _id starts with an ISO timestamp, so reverse _id order is newest first.
  return allDocs<FeedbackDoc>(db, { descending: true, limit, skip, startkey: "fb-\ufff0", endkey: "fb-" });
}

export async function countFeedback(): Promise<number> {
  const db = await getDb("feedback");
  const docs = await findDocs<FeedbackDoc>(db, { selector: { createdAt: { $gt: null } }, fields: ["_id"] } as never);
  return docs.length;
}
