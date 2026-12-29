// src/features/notes/lib/store.test.ts
/**
 * Notes file store against a real temp folder: create, save with conflict check,
 * move and rename, trash and restore, link updates, search, pins and new-note writes.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  MAX_NOTE_BYTES,
  buildIndex,
  createFolder,
  createNote,
  listTree,
  listTrash,
  moveEntry,
  readNote,
  renameEntry,
  restoreTrash,
  saveNote,
  searchNotes,
  trashEntry,
  updateLinks,
} from "./store";
import { writeNewNote } from "./new-note";
import { readPins, writePins } from "./pins";

let base = "";
let root = "";
const FIXED = new Date("2026-01-15T10:00:00.000Z");

async function put(rel: string, content: string, mtime: Date = FIXED): Promise<void> {
  const abs = path.join(root, ...rel.split("/"));
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, content, "utf8");
  await fs.utimes(abs, mtime, mtime);
}

async function exists(rel: string): Promise<boolean> {
  return fs.stat(path.join(root, ...rel.split("/"))).then(
    () => true,
    () => false,
  );
}

before(async () => {
  base = await fs.mkdtemp(path.join(os.tmpdir(), "notes-store-"));
  root = path.join(base, "notes");
  await fs.mkdir(root, { recursive: true });
});

after(async () => {
  await fs.rm(base, { recursive: true, force: true });
});

test("createNote adds .md and gives a free name when taken", async () => {
  await fs.mkdir(path.join(root, "Work"), { recursive: true });
  assert.equal(await createNote(root, "Work", "Plan"), "Work/Plan.md");
  assert.equal(await createNote(root, "Work", "Plan.md"), "Work/Plan 2.md");
  assert.equal(await createNote(root, "Work", "Plan"), "Work/Plan 3.md");
  assert.equal(await readNote(root, "Work/Plan.md").then((d) => d.content), "");
});

test("createNote and createFolder refuse a missing folder or a bad name", async () => {
  await assert.rejects(createNote(root, "Nowhere", "X"), /Folder not found/);
  await assert.rejects(createNote(root, "Work", ".secret"), /cannot start with a dot/);
  await assert.rejects(createFolder(root, "Nowhere", "Sub"), /Folder not found/);
  assert.equal(await createFolder(root, "", "Ideas"), "Ideas");
  assert.equal(await createFolder(root, "", "Ideas"), "Ideas 2");
});

test("listTree lists folders first and skips hidden items", async () => {
  await put(".pins.json", "[]");
  await put(".trash/old.md", "x");
  await put("Zed.md", "z");
  const names = (await listTree(root)).map((e) => `${e.kind}:${e.path}`);
  assert.ok(!names.some((n) => n.includes(".trash") || n.includes(".pins")), names.join(","));
  const firstNote = names.findIndex((n) => n.startsWith("note:"));
  const lastFolder = names.map((n, i) => (n.startsWith("folder:") ? i : -1)).reduce((a, b) => Math.max(a, b));
  assert.ok(lastFolder < firstNote, "folders come before notes");
});

test("listTree on an empty root returns nothing", async () => {
  const empty = path.join(base, "empty-root");
  await fs.mkdir(empty);
  assert.deepEqual(await listTree(empty), []);
});

test("readNote returns content and whole-millisecond mtime", async () => {
  await put("Read/Hello.md", "# Hello");
  const doc = await readNote(root, "Read/Hello.md");
  assert.equal(doc.content, "# Hello");
  assert.equal(doc.mtimeMs, FIXED.getTime());
  await assert.rejects(readNote(root, "Read"), /Not a note path/);
  await assert.rejects(readNote(root, "../outside.md"), /cannot start with a dot|outside/);
});

test("saveNote writes when the expected time matches", async () => {
  await put("Save/A.md", "one");
  const result = await saveNote(root, "Save/A.md", "two", FIXED.getTime());
  assert.equal(result.ok, true);
  assert.equal((await readNote(root, "Save/A.md")).content, "two");
});

test("saveNote refuses a stale copy and reports the current time", async () => {
  await put("Save/B.md", "server");
  const stale = FIXED.getTime() - 60_000;
  const result = await saveNote(root, "Save/B.md", "editor", stale);
  assert.deepEqual(result, { ok: false, conflict: true, mtimeMs: FIXED.getTime() });
  assert.equal((await readNote(root, "Save/B.md")).content, "server");
});

test("saveNote rejects a note over the size limit", async () => {
  await put("Save/Big.md", "x");
  const big = "a".repeat(MAX_NOTE_BYTES + 1);
  await assert.rejects(saveNote(root, "Save/Big.md", big, FIXED.getTime()), /too large to save/);
});

test("readNote refuses a note over the size limit", async () => {
  await put("Save/Huge.md", "a".repeat(MAX_NOTE_BYTES + 1));
  await assert.rejects(readNote(root, "Save/Huge.md"), /too large to open/);
});

test("renameEntry keeps the .md extension and refuses an existing name", async () => {
  await put("Ren/Old.md", "body");
  await put("Ren/Taken.md", "other");
  assert.equal(await renameEntry(root, "Ren/Old.md", "New"), "Ren/New.md");
  assert.equal(await exists("Ren/New.md"), true);
  await assert.rejects(renameEntry(root, "Ren/New.md", "Taken"), /already exists/);
});

test("moveEntry refuses to overwrite and refuses to nest a folder in itself", async () => {
  await put("Mv/src.md", "s");
  await put("Mv/dst/src.md", "d");
  await assert.rejects(moveEntry(root, "Mv/src.md", "Mv/dst"), /already exists/);
  await put("Mv/Box/inner.md", "i");
  await assert.rejects(moveEntry(root, "Mv/Box", "Mv/Box"), /into itself/);
  await assert.rejects(moveEntry(root, "Mv/Box", "Mv/Box/Sub"), /Folder not found/);
  assert.equal(await moveEntry(root, "Mv/src.md", ""), "src.md");
  assert.equal(await exists("src.md"), true);
});

test("trash, list and restore round-trip an item to its place", async () => {
  await put("Bin/Keep.md", "keep me");
  const id = await trashEntry(root, "Bin/Keep.md");
  assert.equal(await exists("Bin/Keep.md"), false);
  const items = await listTrash(root);
  const item = items.find((i) => i.id === id);
  assert.ok(item, "trashed item is listed");
  assert.equal(item.originalPath, "Bin/Keep.md");
  assert.equal(item.kind, "note");
  assert.equal(await restoreTrash(root, id), "Bin/Keep.md");
  assert.equal((await readNote(root, "Bin/Keep.md")).content, "keep me");
});

test("restoreTrash adds a suffix on a name clash and rejects bad ids", async () => {
  await put("Clash/Same.md", "first");
  const id = await trashEntry(root, "Clash/Same.md");
  await put("Clash/Same.md", "second");
  assert.equal(await restoreTrash(root, id), "Clash/Same 2.md");
  await assert.rejects(restoreTrash(root, "../../etc"), /cannot be restored/);
  await assert.rejects(restoreTrash(root, "2026-01-01T00-00-00-000Z__Missing.md"), /not found in the trash/);
});

test("listTrash is empty before anything is deleted", async () => {
  const fresh = path.join(base, "fresh-root");
  await fs.mkdir(fresh);
  assert.deepEqual(await listTrash(fresh), []);
});

test("trashEntry refuses the notes root and missing items", async () => {
  await assert.rejects(trashEntry(root, ""), /Cannot delete the notes root/);
  await assert.rejects(trashEntry(root, "Nothing/Here.md"), /Item not found/);
});

test("updateLinks points [[links]] at a moved note", async () => {
  await put("Links/Index.md", "See [[Links/Plan|the plan]] and [[Other]].");
  const changed = await updateLinks(root, ["Links/Plan.md", "Links/Index.md"], "Links/Plan.md", "Moved/Plan.md");
  assert.equal(changed, 1);
  assert.equal((await readNote(root, "Links/Index.md")).content, "See [[Moved/Plan|the plan]] and [[Other]].");
  assert.equal(await updateLinks(root, ["Links/Index.md"], "Gone.md", "X.md"), 0);
});

test("buildIndex reads title, links and tags of each note", async () => {
  await put("Idx/Idea.md", "# Big idea\n[[Plan]] #idea");
  const entries = (await listTree(root)).filter((e) => e.path.startsWith("Idx/"));
  const index = await buildIndex(root, entries);
  assert.deepEqual(
    index.map((n) => [n.path, n.title, n.links, n.tags]),
    [["Idx/Idea.md", "Big idea", ["Plan"], ["idea"]]],
  );
});

test("searchNotes ranks a name match above a text match and respects empty query", async () => {
  await put("Search/Launch plan.md", "unrelated");
  await put("Search/Random.md", "we will launch the plan soon");
  const entries = (await listTree(root)).filter((e) => e.path.startsWith("Search/"));
  const hits = await searchNotes(root, entries, "launch plan");
  assert.deepEqual(hits.map((h) => h.path), ["Search/Launch plan.md", "Search/Random.md"]);
  assert.deepEqual(await searchNotes(root, entries, "   "), []);
  assert.deepEqual(await searchNotes(root, entries, "zzz-no-match"), []);
  assert.equal((await searchNotes(root, entries, "launch", 1)).length, 1);
});

test("writeNewNote takes a free name and reuses an identical note only when allowed", async () => {
  const first = await writeNewNote(root, "Quick", "Capture", "same text");
  assert.equal(first, "Quick/Capture.md");
  assert.equal(await writeNewNote(root, "Quick", "Capture", "other text"), "Quick/Capture 2.md");
  assert.equal(
    await writeNewNote(root, "Quick", "Capture", "same text", { reuseIdentical: (rel) => rel === first }),
    first,
  );
  await assert.rejects(writeNewNote(root, "Quick", ".hidden", "x"), /cannot start with a dot/);
});

test("pins: missing file gives []; saves dedupe, cap at 200, survive bad JSON", async () => {
  const pinRoot = path.join(base, "pins-root");
  await fs.mkdir(pinRoot);
  assert.deepEqual(await readPins(pinRoot), []);

  await writePins(pinRoot, ["A.md", "B.md", "A.md"]);
  assert.deepEqual(await readPins(pinRoot), ["A.md", "B.md"]);

  const many = Array.from({ length: 250 }, (_, i) => `N${i}.md`);
  await writePins(pinRoot, many);
  assert.equal((await readPins(pinRoot)).length, 200);

  await fs.writeFile(path.join(pinRoot, ".pins.json"), "{not json", "utf8");
  assert.deepEqual(await readPins(pinRoot), []);
  await fs.writeFile(path.join(pinRoot, ".pins.json"), JSON.stringify([1, "ok.md", null]), "utf8");
  assert.deepEqual(await readPins(pinRoot), ["ok.md"]);
});
