/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/figure-timer.test.ts */
// Route /create/studio/figure-timer: saving a finished figure session and reading it back, scoped to the owner.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

// The owner must come from the signed-in identity only. Stub the guard, then run the real actions and reader.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "figure-timer-user-data-"));
const actions = require("./actions") as typeof import("./actions");
const data = require("./data") as typeof import("./data");

after(() => {
  delete require.cache[guardPath];
});

test("a finished figure session is saved for the signed-in owner and counts as its pose total", async () => {
  currentUser = "amy";
  const saved = await actions.logStudioAction({ activity: "figure", correct: 5, total: 5 });
  assert.deepEqual(saved, { ok: true });

  const { username, rows } = await data.readStudioResults();
  assert.equal(username, "amy");
  const figure = rows?.filter((row) => row.activity === "figure") ?? [];
  assert.equal(figure.length, 1);
  assert.deepEqual({ correct: figure[0].correct, total: figure[0].total }, { correct: 5, total: 5 });
});

test("another user cannot see the owner's figure sessions", async () => {
  currentUser = "ben";
  const { username, rows } = await data.readStudioResults();
  assert.equal(username, "ben");
  assert.deepEqual(rows, []);
});

test("a figure session saved by another user does not leak into the owner's history", async () => {
  currentUser = "ben";
  assert.deepEqual(await actions.logStudioAction({ activity: "figure", correct: 2, total: 5 }), { ok: true });

  currentUser = "amy";
  const { rows } = await data.readStudioResults();
  const figure = rows?.filter((row) => row.activity === "figure") ?? [];
  assert.equal(figure.length, 1);
  assert.equal(figure[0].correct, 5);
});

test("invalid input is refused and nothing is saved", async () => {
  currentUser = "cara";
  const bad: Array<[string, unknown]> = [
    ["an activity outside the studio drills", { activity: "figure-timer", correct: 1, total: 1 }],
    ["an activity with a path-like suffix", { activity: "figure/../x", correct: 1, total: 1 }],
    ["a negative count", { activity: "figure", correct: -1, total: 5 }],
    ["a fractional count", { activity: "figure", correct: 2.5, total: 5 }],
    ["a missing total", { activity: "figure", correct: 2 }],
  ];
  for (const [label, input] of bad) {
    const result = await actions.logStudioAction(input as Parameters<typeof actions.logStudioAction>[0]);
    assert.deepEqual(result, { ok: false }, label);
  }
  const { rows } = await data.readStudioResults();
  assert.deepEqual(rows, []);
});

test("a result with more poses drawn than poses set is refused", async () => {
  currentUser = "dev";
  const result = await actions.logStudioAction({ activity: "figure", correct: 7, total: 5 });
  assert.deepEqual(result, { ok: false });
});
