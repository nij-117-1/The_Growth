// src/features/practice/simulator/lib/store-core.ts
/**
 * Pure helpers for the simulator JSON stores: parsing with preservation, and the per-owner cap.
 * No filesystem, no "server-only", no data-dir path. File access lives in store-file.ts.
 *
 * - Every item keeps its original JSON (`raw`). An item that fails validation has `value: null`
 *   and is written back exactly as it was read, so a bad edit or a future schema change cannot erase it.
 * - Items that are valid but not changed are also written back from `raw`, so unknown fields survive.
 * - The per-owner cap only counts and evicts valid items of the same owner. Invalid items have no
 *   reliable owner, so they are never counted or evicted.
 */

export interface StoredEntry<T> {
  /** The item as it is in the file. Written back as-is unless the item is replaced. */
  raw: unknown;
  /** The validated item, or null when it does not pass the schema. */
  value: T | null;
}

export interface StoreDocument<T> {
  /** Name of the array inside the file, e.g. "runs". */
  key: string;
  /** Every other top-level field of the file, kept as it was. */
  root: Record<string, unknown>;
  entries: StoredEntry<T>[];
}

/** The file exists but its shape is wrong. Callers must not write over it. */
export class StoreDamagedError extends Error {
  constructor(message = "Stored data has an unexpected shape.") {
    super(message);
    this.name = "StoreDamagedError";
  }
}

/**
 * Reads a parsed JSON value. `null` (missing or blank file) gives an empty document.
 * A root that is not an object, or a `key` that is not an array, throws StoreDamagedError.
 */
export function readStoreDocument<T>(
  data: unknown,
  key: string,
  parse: (raw: unknown) => T | null,
): StoreDocument<T> {
  if (data === null || data === undefined) return { key, root: {}, entries: [] };
  if (typeof data !== "object" || Array.isArray(data)) throw new StoreDamagedError();
  const root = data as Record<string, unknown>;
  const list = root[key];
  if (list === undefined) return { key, root, entries: [] };
  if (!Array.isArray(list)) throw new StoreDamagedError();
  return {
    key,
    root,
    entries: list.map((raw) => ({ raw, value: parse(raw) })),
  };
}

/** The valid items, in file order. */
export function documentItems<T>(doc: StoreDocument<T>): T[] {
  return doc.entries.flatMap((entry) => (entry.value === null ? [] : [entry.value]));
}

/** The JSON to write: every entry's raw form, plus the other top-level fields. */
export function documentToJson<T>(doc: StoreDocument<T>): Record<string, unknown> {
  return { ...doc.root, [doc.key]: doc.entries.map((entry) => entry.raw) };
}

export interface CapOptions<T> {
  /** Most valid items kept for each owner. */
  cap: number;
  ownerOf: (item: T) => string | null;
  updatedAtOf: (item: T) => string;
  idOf: (item: T) => string;
  /** This item is never evicted (the one just saved). */
  keepId?: string;
}

/**
 * Keeps at most `cap` valid items for each owner. When an owner is over the cap, that owner's
 * least recently updated items are dropped. Other owners are never touched.
 */
export function capPerOwner<T>(doc: StoreDocument<T>, options: CapOptions<T>): StoreDocument<T> {
  const groups = new Map<string | null, StoredEntry<T>[]>();
  for (const entry of doc.entries) {
    if (entry.value === null) continue;
    const owner = options.ownerOf(entry.value);
    const group = groups.get(owner) ?? [];
    group.push(entry);
    groups.set(owner, group);
  }

  const isProtected = (entry: StoredEntry<T>): boolean =>
    options.keepId !== undefined && entry.value !== null && options.idOf(entry.value) === options.keepId;

  const evicted = new Set<StoredEntry<T>>();
  for (const group of groups.values()) {
    if (group.length <= options.cap) continue;
    const ranked = [...group].sort((a, b) => {
      if (isProtected(a)) return -1;
      if (isProtected(b)) return 1;
      const newer = options.updatedAtOf(b.value as T);
      const older = options.updatedAtOf(a.value as T);
      return newer < older ? -1 : newer > older ? 1 : 0;
    });
    for (const entry of ranked.slice(options.cap)) evicted.add(entry);
  }

  if (evicted.size === 0) return doc;
  return { ...doc, entries: doc.entries.filter((entry) => !evicted.has(entry)) };
}
