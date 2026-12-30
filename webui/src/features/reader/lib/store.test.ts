/**
 * Tests for the Margin library store: owner scoping, upload checks, subject tagging and removal.
 * Uses its own temp USER_DATA_DIR. Run from webui/ with: node -e "require('jiti')(process.cwd())('./src/features/reader/lib/store.test.ts')"
 */
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { randomUUID } from "node:crypto";

// The owner must come from the signed-in identity only. Stub the guard, then run the real store.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

const userDataDir = mkdtempSync(path.join(tmpdir(), "reader-user-data-"));
process.env.USER_DATA_DIR = userDataDir;
process.env.READER_MAX_MB = "1";
const store = require("./store") as typeof import("./store");
const subjects = require("../../master-subject/lib/store") as typeof import("../../master-subject/lib/store");

after(() => {
  delete require.cache[guardPath];
});

/** Makes `id` the user's active master subject. Uploads need one (report 072), so tests that add a PDF call this first. */
async function activateSubject(username: string, id = "math") {
  await subjects.updateMasterSubjectFile(username, (file) => {
    if (!file.subjects.some((item) => item.id === id)) {
      file.subjects.push({ id, name: "Maths", description: "", kind: "knowledge", profile: {}, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" });
    }
    file.activeId = id;
  });
}

const pdfBody = (size = 64) => {
  const bytes = new Uint8Array(size);
  bytes.set(new TextEncoder().encode("%PDF-1.4\n"));
  return bytes;
};
const streamOf = (bytes: Uint8Array) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });

test("a user sees only their own documents", async () => {
  currentUser = "amy";
  await activateSubject("amy");
  const amys = await store.addDocument("Amy notes", streamOf(pdfBody()));

  currentUser = "ben";
  assert.deepEqual(await store.listDocuments(), []);
  assert.equal(await store.getDocument(amys.id), null);
  await assert.rejects(store.patchDocument(amys.id, { starred: true }), store.ReaderError);
  await assert.rejects(store.changeMarks(amys.id, []), store.ReaderError);
  await store.removeDocument(amys.id);

  currentUser = "amy";
  const stillThere = await store.getDocument(amys.id);
  assert.ok(stillThere, "amy's document must survive ben's remove");
  assert.equal(stillThere.doc.title, "Amy notes");
});

test("an upload that is not a PDF is refused and leaves nothing behind", async () => {
  currentUser = "cara";
  await activateSubject("cara");
  await assert.rejects(
    store.addDocument("Plain text", streamOf(new TextEncoder().encode("hello world, not a pdf"))),
    (error: unknown) => error instanceof store.ReaderError && /not a PDF/.test(error.message),
  );
  assert.deepEqual(await store.listDocuments(), []);
  const filesDir = path.join(userDataDir, "cara", "reader", "files");
  const leftovers = existsSync(filesDir) ? readdirSync(filesDir) : [];
  assert.deepEqual(leftovers, []);
});

test("an upload over the size limit is refused", async () => {
  currentUser = "dan";
  await activateSubject("dan");
  const tooBig = pdfBody(1024 * 1024 + 1);
  await assert.rejects(store.addDocument("Too big", streamOf(tooBig)), (error: unknown) => error instanceof store.ReaderError && /1 MB/.test(error.message));
  assert.deepEqual(await store.listDocuments(), []);
});

test("a PDF is refused when no subject is active, and tagged with the active subject when one is", async () => {
  currentUser = "eve";
  await assert.rejects(
    store.addDocument("Before subjects", streamOf(pdfBody())),
    (error: unknown) => error instanceof store.ReaderError && /Choose a master subject/.test(error.message),
  );
  assert.deepEqual(await store.listDocuments(), []);

  await activateSubject("eve");
  const tagged = await store.addDocument("Algebra", streamOf(pdfBody()));
  assert.equal(tagged.masterSubjectId, "math");
});

test("invalid document ids are never looked up", async () => {
  currentUser = "amy";
  assert.equal(await store.getDocument("../../etc/passwd"), null);
  assert.equal(await store.getDocument("not-a-uuid"), null);
  assert.equal(await store.getDocument(randomUUID()), null);
});

test("an invalid username is refused before any file is touched", async () => {
  for (const bad of ["../escape", "..", "has space", ""]) {
    currentUser = bad;
    await assert.rejects(store.listDocuments(), (error: unknown) => error instanceof store.ReaderError && /Invalid username/.test(error.message), `username ${JSON.stringify(bad)}`);
  }
  currentUser = "amy";
});

test("changing marks or patching a document that does not exist is refused", async () => {
  currentUser = "amy";
  const missing = randomUUID();
  await assert.rejects(store.changeMarks(missing, [{ type: "delete", id: randomUUID() }]), /no longer exists/);
  await assert.rejects(store.patchDocument(missing, { starred: true }), /no longer exists/);
});

test("removing a document deletes its entry and its PDF file", async () => {
  currentUser = "fay";
  await activateSubject("fay");
  const doc = await store.addDocument("Short-lived", streamOf(pdfBody()));
  const pdf = store.pdfFile(path.join(userDataDir, "fay", "reader"), doc.id);
  assert.ok(existsSync(pdf));

  await store.removeDocument(doc.id);
  assert.deepEqual(await store.listDocuments(), []);
  assert.equal(existsSync(pdf), false);
});
