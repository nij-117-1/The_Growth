import assert from "node:assert/strict";
import path from "node:path";
import { after, test } from "node:test";

// The owner must come from the signed-in identity only. Stub the guard, then run the real gym actions.
let currentUser: string | null = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = {
  validateIdentity: async () => {
    if (!currentUser) throw new Error("Sign in first.");
    return { username: currentUser, email: "", groups: [], mustChangePassword: false };
  },
};
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;
// Cache revalidation needs a running Next request; it is not what these tests check.
const cachePath = require.resolve("next/cache");
require.cache[cachePath] = { id: cachePath, filename: cachePath, loaded: true, exports: { revalidatePath: () => undefined } } as unknown as NodeJS.Module;

const actions = require("../../actions") as typeof import("../../actions");

after(() => {
  delete require.cache[guardPath];
  delete require.cache[cachePath];
});

const EX = "feel-perspective";
const retell = "I saw the dishes piled up. I felt ignored. What I needed was a clear plan for who does what.";

test("a Perspective Switch attempt is saved for its owner, as Feel, and is trimmed", async () => {
  currentUser = "amy";
  const result = await actions.saveAttemptAction({ exerciseId: EX, field: "", prompt: "Tell it as your flatmate.", response: `  ${retell}  ` });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.app, "feel");
  assert.equal(result.data.exerciseId, EX);
  assert.equal(result.data.response, retell);
  assert.equal(result.data.feedback, null);
});

test("another user cannot list or delete an owner's attempt", async () => {
  currentUser = "amy";
  const mine = await actions.listAttemptsAction(EX);
  assert.equal(mine.ok && mine.data.length, 1);
  const id = mine.ok ? mine.data[0].id : "";

  currentUser = "ben";
  const theirs = await actions.listAttemptsAction(EX);
  assert.deepEqual(theirs.ok && theirs.data, []);
  assert.equal((await actions.deleteAttemptAction(id)).ok, true);

  currentUser = "amy";
  const after1 = await actions.listAttemptsAction(EX);
  assert.equal(after1.ok && after1.data.length, 1);
});

test("the list only shows attempts for this exercise", async () => {
  currentUser = "amy";
  await actions.saveAttemptAction({ exerciseId: "feel-listening", field: "", prompt: "A friend says no, it's fine.", response: "They might mean they feel left out." });
  const list = await actions.listAttemptsAction(EX);
  assert.ok(list.ok);
  assert.ok(list.ok && list.data.every((a) => a.exerciseId === EX));
  assert.equal(list.ok && list.data.length, 1);
});

test("an empty, blank or over-long attempt is refused and nothing is saved", async () => {
  currentUser = "amy";
  const before = await actions.listAttemptsAction(EX);
  const beforeCount = before.ok ? before.data.length : -1;
  const bad = [
    { exerciseId: EX, field: "", prompt: "Tell it as your parent.", response: "" },
    { exerciseId: EX, field: "", prompt: "Tell it as your parent.", response: "   \n  " },
    { exerciseId: EX, field: "", prompt: "Tell it as your parent.", response: "x".repeat(8001) },
  ];
  for (const input of bad) {
    const result = await actions.saveAttemptAction(input);
    assert.deepEqual(result, { ok: false, error: "Write something first." });
  }
  const after2 = await actions.listAttemptsAction(EX);
  assert.equal(after2.ok && after2.data.length, beforeCount);
});

test("getting AI feedback refuses an empty attempt or an unknown exercise before any model call", async () => {
  currentUser = "amy";
  assert.deepEqual(
    await actions.coachAction({ exerciseId: EX, field: "", prompt: "Tell it as your friend.", response: "   " }, null),
    { ok: false, error: "Add your attempt first." },
  );
  assert.deepEqual(
    await actions.coachAction({ exerciseId: "no-such-exercise", field: "", prompt: "x", response: "something" }, null),
    { ok: false, error: "Unknown exercise." },
  );
});

test("getting AI feedback refuses an over-long attempt before any model call", async () => {
  currentUser = "amy";
  assert.deepEqual(
    await actions.coachAction({ exerciseId: EX, field: "", prompt: "Tell it as your friend.", response: "x".repeat(8001) }, null),
    { ok: false, error: "Your answer is too long." },
  );
});

test("a signed-out request is refused and writes nothing", async () => {
  currentUser = null;
  const saved = await actions.saveAttemptAction({ exerciseId: EX, field: "", prompt: "p", response: "Signed out try." });
  assert.deepEqual(saved, { ok: false, error: "Sign in first." });
  const listed = await actions.listAttemptsAction(EX);
  assert.deepEqual(listed, { ok: false, error: "Sign in first." });
  currentUser = "amy";
  const mine = await actions.listAttemptsAction(EX);
  assert.ok(mine.ok && mine.data.every((a) => a.response !== "Signed out try."));
});
