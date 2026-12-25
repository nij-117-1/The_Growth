// src/features/practice/simulator/lib/store-core.test.ts
/**
 * Tests for the simulator store safety rules. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/simulator/lib/store-core.test.ts')"
 * The pure rules (store-core) are tested directly. The file cases use real temp files under /tmp/opencode.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { UserFacingError } from "../../../../lib/action-result";
import {
  capPerOwner,
  documentItems,
  documentToJson,
  readStoreDocument,
  type StoreDocument,
} from "./store-core";
import { loadStoreDocument, STORE_DAMAGED_MESSAGE, updateStoreDocument } from "./store-file";

interface Item {
  id: string;
  owner: string;
  updatedAt: string;
}

const KEY = "items";

function parseItem(raw: unknown): Item | null {
  if (typeof raw !== "object" || raw === null) return null;
  const candidate = raw as Partial<Item>;
  if (typeof candidate.id !== "string") return null;
  if (typeof candidate.owner !== "string") return null;
  if (typeof candidate.updatedAt !== "string") return null;
  return raw as Item;
}

const item = (id: string, owner: string, day: number): Item => ({
  id,
  owner,
  updatedAt: `2026-01-${String(day).padStart(2, "0")}T00:00:00.000Z`,
});

function docFrom(items: unknown[]): StoreDocument<Item> {
  return readStoreDocument({ [KEY]: items }, KEY, parseItem);
}

let dir: string;

before(async () => {
  await mkdir("/tmp/opencode", { recursive: true });
  dir = await mkdtemp(path.join("/tmp/opencode", "store-core-"));
});

after(async () => {
  await rm(dir, { recursive: true, force: true });
});

test("a missing file gives an empty document", async () => {
  const doc = await loadStoreDocument(path.join(dir, "missing.json"), KEY, parseItem);
  assert.deepEqual(documentItems(doc), []);
  assert.deepEqual(readStoreDocument(null, KEY, parseItem).entries, []);
});

test("a damaged file throws and is never overwritten", async () => {
  const file = path.join(dir, "damaged.json");
  const broken = '{"items": [ {"id": "a"';
  await writeFile(file, broken, "utf8");

  await assert.rejects(loadStoreDocument(file, KEY, parseItem), (error: unknown) => {
    assert.ok(error instanceof UserFacingError);
    assert.equal(error.message, STORE_DAMAGED_MESSAGE);
    assert.match(error.message, /Nothing was changed/);
    return true;
  });

  let changed = false;
  await assert.rejects(
    updateStoreDocument(file, KEY, parseItem, (doc) => {
      changed = true;
      return { doc: docFrom([item("new", "u1", 1)]), result: true };
    }),
    UserFacingError,
  );
  assert.equal(changed, false, "the change must not run on a damaged file");
  assert.equal(await readFile(file, "utf8"), broken, "the damaged file must stay as it was");
});

test("a file with the wrong shape throws instead of reading as empty", () => {
  assert.throws(() => readStoreDocument([], KEY, parseItem), /unexpected shape/);
  assert.throws(() => readStoreDocument({ [KEY]: 5 }, KEY, parseItem), /unexpected shape/);
});

test("invalid items are preserved on write, and other top-level fields are kept", async () => {
  const file = path.join(dir, "preserve.json");
  const original = {
    version: 2,
    [KEY]: [item("keep-me", "u1", 1), { bogus: true, note: "future schema" }, "not even an object"],
  };
  await writeFile(file, JSON.stringify(original), "utf8");

  await updateStoreDocument(file, KEY, parseItem, (doc) => {
    const entries = [...doc.entries, { raw: item("new", "u1", 5), value: item("new", "u1", 5) }];
    return { doc: { ...doc, entries }, result: null };
  });

  const written = JSON.parse(await readFile(file, "utf8")) as Record<string, unknown>;
  assert.equal(written.version, 2);
  assert.deepEqual(written[KEY], [
    item("keep-me", "u1", 1),
    { bogus: true, note: "future schema" },
    "not even an object",
    item("new", "u1", 5),
  ]);
});

test("the per-owner cap evicts only that owner's least recently updated items", () => {
  const doc = docFrom([
    item("b-old", "bob", 1), // oldest of all, but belongs to another owner
    item("a1", "ann", 2),
    item("a2", "ann", 3),
    item("a3", "ann", 4),
    item("a4", "ann", 5),
  ]);

  const capped = capPerOwner(doc, {
    cap: 2,
    ownerOf: (x) => x.owner,
    updatedAtOf: (x) => x.updatedAt,
    idOf: (x) => x.id,
  });

  assert.deepEqual(
    documentItems(capped).map((x) => x.id),
    ["b-old", "a3", "a4"],
  );
});

test("another owner is never evicted, even when the cap is hit by one owner", () => {
  const doc = docFrom([
    item("bob-1", "bob", 1),
    item("bob-2", "bob", 2),
    item("ann-1", "ann", 3),
    item("ann-2", "ann", 4),
    item("ann-3", "ann", 5),
  ]);

  const capped = capPerOwner(doc, {
    cap: 2,
    ownerOf: (x) => x.owner,
    updatedAtOf: (x) => x.updatedAt,
    idOf: (x) => x.id,
  });

  const kept = documentItems(capped);
  assert.deepEqual(
    kept.filter((x) => x.owner === "bob").map((x) => x.id),
    ["bob-1", "bob-2"],
  );
  assert.deepEqual(
    kept.filter((x) => x.owner === "ann").map((x) => x.id),
    ["ann-2", "ann-3"],
  );
});

test("the item just saved is never evicted by the cap", () => {
  const doc = docFrom([item("ann-old", "ann", 1), item("ann-mid", "ann", 2), item("ann-new", "ann", 3)]);

  const capped = capPerOwner(doc, {
    cap: 2,
    ownerOf: (x) => x.owner,
    updatedAtOf: (x) => x.updatedAt,
    idOf: (x) => x.id,
    keepId: "ann-old",
  });

  assert.deepEqual(
    documentItems(capped).map((x) => x.id),
    ["ann-old", "ann-new"],
  );
});

test("invalid items are not counted or evicted by the cap, and unchanged items keep their raw form", () => {
  const raw = { id: "ann-1", owner: "ann", updatedAt: "2026-01-01T00:00:00.000Z", extra: "kept" };
  const doc = readStoreDocument({ [KEY]: [raw, { junk: 1 }] }, KEY, parseItem);
  const capped = capPerOwner(doc, {
    cap: 1,
    ownerOf: (x) => x.owner,
    updatedAtOf: (x) => x.updatedAt,
    idOf: (x) => x.id,
  });
  assert.deepEqual(documentToJson(capped)[KEY], [raw, { junk: 1 }]);
});
