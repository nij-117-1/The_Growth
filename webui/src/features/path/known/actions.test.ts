/**
 * Tests for the "Get known" server actions: owner scoping (one person cannot read or change another's
 * entries or profile), the path checks, the entry limit, edit and delete by id, and draft input checks
 * that fail before any model call. Nothing here calls a model.
 *
 * The signed-in user comes from the session cookie, which does not exist outside a request, so the
 * identity lookup is replaced with a stub before the actions load. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/path/known/actions.test.ts
 */
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import { readKnown } from "./lib/store";
import { KNOWN_LIMITS, type Entry, type EntryInput } from "./types";

let signedInAs = "known-alice";

let actions: typeof import("./actions");
before(async () => {
  const guard = (await import("@/features/identity/lib/auth-guard")) as unknown as { validateIdentity: unknown };
  guard.validateIdentity = async () => ({ username: signedInAs, email: "", groups: [], mustChangePassword: false });
  // revalidatePath only works inside a Next.js request, so it is replaced with a no-op here.
  const cache = (await import("next/cache")) as unknown as { revalidatePath: unknown };
  cache.revalidatePath = () => undefined;
  actions = await import("./actions");
});

const CREATED = "2026-01-10T09:00:00.000Z";

function path(id: string) {
  return { id, goal: "Become a great teacher", field: "Teacher", pack: "general", stages: [], stageId: "", createdAt: CREATED, updatedAt: CREATED };
}

/** Gives a user one path, which is their active path. */
async function givePath(username: string, id: string) {
  await writeUserData(username, "path.paths", { activeId: id, paths: [path(id)] });
}

function entry(overrides: Partial<EntryInput> = {}): EntryInput {
  return { type: "talk", title: "Lesson study", date: "2026-02-03", link: "", note: "", ideaId: "", ...overrides };
}

test("a user can save an entry on their own path and read it back", async () => {
  signedInAs = "known-owner";
  await givePath(signedInAs, "p-owner");
  const result = await actions.saveEntryAction("p-owner", entry({ title: "  Maths club  " }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.title, "Maths club");
  assert.equal(result.data.pathId, "p-owner");
  const doc = await readKnown(signedInAs);
  assert.deepEqual(doc.entries.map((e) => e.id), [result.data.id]);
});

test("saving onto a path the user does not own is refused and writes nothing", async () => {
  signedInAs = "known-thief-target";
  await givePath(signedInAs, "p-mine");
  const result = await actions.saveEntryAction("p-not-mine", entry());
  assert.deepEqual(result, { ok: false, error: "That path no longer exists. Reload the page." });
  assert.deepEqual((await readKnown(signedInAs)).entries, []);
});

test("another user's entries are not visible to, and cannot be edited by, a different user", async () => {
  signedInAs = "known-carol";
  await givePath(signedInAs, "p-carol");
  const carol = await actions.saveEntryAction("p-carol", entry({ title: "Carol's talk" }));
  assert.equal(carol.ok, true);
  if (!carol.ok) return;

  signedInAs = "known-dave";
  await givePath(signedInAs, "p-dave");
  assert.deepEqual((await readKnown(signedInAs)).entries, []);

  // Dave tries to edit Carol's entry, using his own path id and Carol's entry id.
  const edit = await actions.saveEntryAction("p-dave", entry({ title: "Hijacked" }), carol.data.id);
  assert.deepEqual(edit, { ok: false, error: "That entry was not found. It may have been deleted." });
  assert.deepEqual((await readKnown("known-carol")).entries.map((e) => e.title), ["Carol's talk"]);
});

test("editing keeps the original id and creation time", async () => {
  signedInAs = "known-edit";
  await givePath(signedInAs, "p-edit");
  const first = await actions.saveEntryAction("p-edit", entry({ title: "First" }));
  assert.equal(first.ok, true);
  if (!first.ok) return;
  const edited = await actions.saveEntryAction("p-edit", entry({ title: "Second", note: "more" }), first.data.id);
  assert.equal(edited.ok, true);
  if (!edited.ok) return;
  assert.equal(edited.data.id, first.data.id);
  assert.equal(edited.data.createdAt, first.data.createdAt);
  const doc = await readKnown(signedInAs);
  assert.equal(doc.entries.length, 1);
  assert.equal(doc.entries[0].title, "Second");
});

test("editing an entry id that does not exist is refused", async () => {
  signedInAs = "known-missing";
  await givePath(signedInAs, "p-missing");
  const result = await actions.saveEntryAction("p-missing", entry(), "no-such-entry");
  assert.deepEqual(result, { ok: false, error: "That entry was not found. It may have been deleted." });
});

test("invalid input is refused with the first validation message and writes nothing", async () => {
  signedInAs = "known-invalid";
  await givePath(signedInAs, "p-invalid");
  const cases: Array<[Partial<EntryInput>, string]> = [
    [{ title: "   " }, "Give it a title."],
    [{ date: "2026-02-30" }, "Pick a real date."],
    [{ date: "1940-01-01" }, "Pick a date after 1949."],
    [{ link: "javascript:alert(1)" }, "Use a full web address that starts with https:// or http://"],
  ];
  for (const [overrides, message] of cases) {
    const result = await actions.saveEntryAction("p-invalid", entry(overrides));
    assert.deepEqual(result, { ok: false, error: message }, JSON.stringify(overrides));
  }
  assert.deepEqual((await readKnown(signedInAs)).entries, []);
});

test("a date more than one day ahead is refused, and tomorrow is allowed", async () => {
  signedInAs = "known-future";
  await givePath(signedInAs, "p-future");
  const far = await actions.saveEntryAction("p-future", entry({ date: "2099-01-01" }));
  assert.deepEqual(far, { ok: false, error: "Add work after it has happened. That date is in the future." });
  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const near = await actions.saveEntryAction("p-future", entry({ date: tomorrow.toISOString().slice(0, 10) }));
  assert.equal(near.ok, true);
});

test("an entry limit per path is enforced, but another path still has room", async () => {
  signedInAs = "known-limit";
  await givePath(signedInAs, "p-full");
  const full = Array.from({ length: KNOWN_LIMITS.entries }, (_, i) => ({
    ...entry({ title: `Work ${i}` }),
    id: `e-${i}`,
    pathId: "p-full",
    createdAt: CREATED,
  })) as Entry[];
  await writeUserData(signedInAs, "path.known", { entries: full, profiles: [] });

  const refused = await actions.saveEntryAction("p-full", entry({ title: "one too many" }));
  assert.deepEqual(refused, {
    ok: false,
    error: `You can keep up to ${KNOWN_LIMITS.entries} entries on one path. Delete one first.`,
  });

  await writeUserData(signedInAs, "path.paths", { activeId: "p-full", paths: [path("p-full"), path("p-room")] });
  const other = await actions.saveEntryAction("p-room", entry({ title: "elsewhere" }));
  assert.equal(other.ok, true, "the limit is per path, so a second path still has room");
});

test("delete removes only the named entry on the named path", async () => {
  signedInAs = "known-delete";
  await givePath(signedInAs, "p-del");
  const keep = await actions.saveEntryAction("p-del", entry({ title: "Keep" }));
  const drop = await actions.saveEntryAction("p-del", entry({ title: "Drop" }));
  assert.ok(keep.ok && drop.ok);
  if (!keep.ok || !drop.ok) return;

  assert.deepEqual(await actions.deleteEntryAction(drop.data.id, "p-other-path"), { ok: true, data: null });
  assert.equal((await readKnown(signedInAs)).entries.length, 2, "wrong path id deletes nothing");

  assert.deepEqual(await actions.deleteEntryAction(drop.data.id, "p-del"), { ok: true, data: null });
  assert.deepEqual((await readKnown(signedInAs)).entries.map((e) => e.title), ["Keep"]);
});

test("delete with an empty id is refused", async () => {
  signedInAs = "known-delete-empty";
  const result = await actions.deleteEntryAction("", "p-x");
  assert.deepEqual(result, { ok: false, error: "That entry was not found." });
});

test("a profile is saved per path, replacing the earlier one for that path only", async () => {
  signedInAs = "known-profile";
  await givePath(signedInAs, "p-prof");
  const first = await actions.saveProfileAction({ pathId: "p-prof", name: "Sam Example", about: "Old" });
  assert.equal(first.ok, true);
  const second = await actions.saveProfileAction({ pathId: "p-prof", name: "Sam Example", about: "New" });
  assert.equal(second.ok, true);
  const doc = await readKnown(signedInAs);
  assert.equal(doc.profiles.length, 1);
  assert.equal(doc.profiles[0].about, "New");
});

test("a profile for a path the user does not own is refused", async () => {
  signedInAs = "known-profile-other";
  await givePath(signedInAs, "p-own");
  const result = await actions.saveProfileAction({ pathId: "p-someone-else", name: "", about: "x" });
  assert.deepEqual(result, { ok: false, error: "That path no longer exists. Reload the page." });
  assert.deepEqual((await readKnown(signedInAs)).profiles, []);
});

test("an over-long name or about text is refused with the limits", async () => {
  signedInAs = "known-profile-long";
  await givePath(signedInAs, "p-long");
  const result = await actions.saveProfileAction({ pathId: "p-long", name: "n".repeat(KNOWN_LIMITS.name + 1), about: "" });
  assert.deepEqual(result, {
    ok: false,
    error: `Keep your name under ${KNOWN_LIMITS.name} and About me under ${KNOWN_LIMITS.about} characters.`,
  });
});

test("a draft is refused before any model call when the entry list is empty or too long", async () => {
  signedInAs = "known-draft-count";
  await givePath(signedInAs, "p-draft");
  const message = `Tick between 1 and ${KNOWN_LIMITS.aiEntries} entries first.`;
  assert.deepEqual(await actions.draftAction({ pathId: "p-draft", kind: "bio", entryIds: [] }), { ok: false, error: message });
  const tooMany = Array.from({ length: KNOWN_LIMITS.aiEntries + 1 }, (_, i) => `e-${i}`);
  assert.deepEqual(await actions.draftAction({ pathId: "p-draft", kind: "bio", entryIds: tooMany }), { ok: false, error: message });
});

test("a draft is refused for a path the user does not own, before any model call", async () => {
  signedInAs = "known-draft-owner";
  await givePath(signedInAs, "p-real");
  const result = await actions.draftAction({ pathId: "p-fake", kind: "post", entryIds: ["e-1"] });
  assert.deepEqual(result, { ok: false, error: "That path no longer exists. Reload the page." });
});

test("a draft is refused when the chosen entries are not the user's", async () => {
  signedInAs = "known-draft-ids";
  await givePath(signedInAs, "p-ids");
  const result = await actions.draftAction({ pathId: "p-ids", kind: "bio", entryIds: ["someone-elses-entry"] });
  assert.deepEqual(result, { ok: false, error: "Those entries were not found. Reload the page." });
});
