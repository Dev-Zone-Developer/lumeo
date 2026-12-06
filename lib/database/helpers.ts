import "server-only";

export class NotFoundError extends Error {
  constructor(message = "Document not found") {
    super(message);
    this.name = "NotFoundError";
  }
}
export class ConflictError extends Error {
  constructor(message = "Document was modified by another request") {
    super(message);
    this.name = "ConflictError";
  }
}
export class DatabaseError extends Error {
  constructor(message: string, public readonly original?: unknown) {
    super(message);
    this.name = "DatabaseError";
  }
}

type Db = PouchDB.Database;
export type Doc<T> = T & { _id: string; _rev: string };

function translate(e: unknown): never {
  if (e instanceof NotFoundError || e instanceof ConflictError || e instanceof DatabaseError) throw e;
  const err = e as { status?: number; message?: string };
  if (err?.status === 404) throw new NotFoundError();
  if (err?.status === 409) throw new ConflictError();
  throw new DatabaseError(err?.message || "Database operation failed", e);
}

export async function createDoc<T extends object>(db: Db, doc: T & { _id: string }): Promise<Doc<T>> {
  try {
    const res = await db.put(doc);
    return { ...doc, _rev: res.rev } as Doc<T>;
  } catch (e) {
    return translate(e);
  }
}

export async function getDoc<T extends object>(db: Db, id: string): Promise<Doc<T>> {
  try {
    return (await db.get(id)) as unknown as Doc<T>;
  } catch (e) {
    return translate(e);
  }
}

export async function getDocOrNull<T extends object>(db: Db, id: string): Promise<Doc<T> | null> {
  try {
    return await getDoc<T>(db, id);
  } catch (e) {
    if (e instanceof NotFoundError) return null;
    throw e;
  }
}

/**
 * Read-modify-write with the *current* revision. If another writer wins the race
 * (409), the document is re-read and the mutation re-applied.
 */
export async function updateDoc<T extends object>(
  db: Db,
  id: string,
  mutate: (current: Doc<T>) => Partial<T>,
  retries = 5,
): Promise<Doc<T>> {
  for (let attempt = 0; ; attempt++) {
    const current = await getDoc<T>(db, id);
    const next = { ...current, ...mutate(current), _id: current._id, _rev: current._rev };
    try {
      const res = await db.put(next);
      return { ...next, _rev: res.rev } as Doc<T>;
    } catch (e) {
      if ((e as { status?: number }).status === 409 && attempt < retries) continue;
      return translate(e);
    }
  }
}

export async function deleteDoc(db: Db, id: string, retries = 5): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    const current = await getDoc<object>(db, id);
    try {
      await db.remove(current._id, current._rev);
      return;
    } catch (e) {
      if ((e as { status?: number }).status === 409 && attempt < retries) continue;
      return translate(e);
    }
  }
}

export async function findDocs<T extends object>(db: Db, request: PouchDB.Find.FindRequest<T>): Promise<Doc<T>[]> {
  try {
    const res = await db.find(request as PouchDB.Find.FindRequest<object>);
    return res.docs as unknown as Doc<T>[];
  } catch (e) {
    return translate(e);
  }
}

export async function allDocs<T extends object>(
  db: Db,
  opts: { startkey?: string; endkey?: string; limit?: number; skip?: number; descending?: boolean } = {},
): Promise<Doc<T>[]> {
  try {
    const res = await db.allDocs({ include_docs: true, ...opts });
    return res.rows
      .map((r) => r.doc)
      .filter((d): d is NonNullable<typeof d> => !!d && !d._id.startsWith("_design/")) as unknown as Doc<T>[];
  } catch (e) {
    return translate(e);
  }
}

export async function countDocs(db: Db, selector: PouchDB.Find.Selector = {}): Promise<number> {
  try {
    const res = await db.find({ selector, fields: ["_id"] });
    return res.docs.length;
  } catch (e) {
    return translate(e);
  }
}
