import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, beforeEach, test } from "node:test";

// Stub only the identity. The real actions, history rules and per-user store run against a temp USER_DATA_DIR.
const root = process.cwd();
let currentUser = "amy";
let identityError: Error | null = null;

const stubs: Record<string, unknown> = {
  "src/features/ai/lib/llm.ts": {
    getCurrentIdentity: async () => {
      if (identityError) throw identityError;
      return { username: currentUser, email: "", groups: [], mustChangePassword: false };
    },
  },
};
const stubPaths = Object.keys(stubs).map((rel) => path.join(root, rel));
stubPaths.forEach((file, i) => {
  require.cache[file] = { id: file, filename: file, loaded: true, exports: Object.values(stubs)[i] } as unknown as NodeJS.Module;
});

const actions = require("./actions") as typeof import("./actions");

after(() => {
  for (const file of stubPaths) delete require.cache[file];
});

let dataRoot = "";
beforeEach(() => {
  dataRoot = mkdtempSync(path.join(tmpdir(), "tts-action-data-"));
  process.env.USER_DATA_DIR = dataRoot;
  currentUser = "amy";
  identityError = null;
});

const historyFile = (username: string) => path.join(dataRoot, username, "text-to-speech.json");

test("empty state: a new user has an empty history", async () => {
  assert.deepEqual(await actions.loadSpeechHistory(), { ok: true, data: [] });
});

test("happy path: a reading is recorded and then listed for the same user", async () => {
  const saved = await actions.recordSpeech({ text: "Hello from Amy.", voice: "Ava" });
  assert.equal(saved.ok, true);
  if (!saved.ok) return;
  assert.equal(saved.data.length, 1);
  assert.equal(saved.data[0].text, "Hello from Amy.");
  assert.equal(saved.data[0].voice, "Ava");

  const loaded = await actions.loadSpeechHistory();
  assert.deepEqual(loaded, saved);
});

test("the same text with the same voice is listed once, at the top", async () => {
  await actions.recordSpeech({ text: "First line.", voice: "Ava" });
  await actions.recordSpeech({ text: "Second line.", voice: "Ava" });
  const again = await actions.recordSpeech({ text: "First line.", voice: "Ava" });
  assert.ok(again.ok);
  if (!again.ok) return;
  assert.deepEqual(again.data.map((item) => item.text), ["First line.", "Second line."]);
});

test("boundary: a voice name longer than 200 characters is cut to 200", async () => {
  const result = await actions.recordSpeech({ text: "Hi.", voice: "v".repeat(500) });
  assert.ok(result.ok);
  if (!result.ok) return;
  assert.equal(result.data[0].voice.length, 200);
});

test("owner scope: one user's history is not visible to another user", async () => {
  await actions.recordSpeech({ text: "Amy's private note.", voice: "Ava" });

  currentUser = "ben";
  assert.deepEqual(await actions.loadSpeechHistory(), { ok: true, data: [] });

  const benResult = await actions.recordSpeech({ text: "Ben's note.", voice: "Ben" });
  assert.ok(benResult.ok);
  if (!benResult.ok) return;
  assert.deepEqual(benResult.data.map((item) => item.text), ["Ben's note."]);

  currentUser = "amy";
  const amy = await actions.loadSpeechHistory();
  assert.ok(amy.ok);
  if (!amy.ok) return;
  assert.deepEqual(amy.data.map((item) => item.text), ["Amy's private note."]);
});

test("owner scope: clearing one user's history leaves another user's history alone", async () => {
  await actions.recordSpeech({ text: "Amy's note.", voice: "Ava" });
  currentUser = "ben";
  await actions.recordSpeech({ text: "Ben's note.", voice: "Ben" });

  assert.deepEqual(await actions.clearSpeechHistory(), { ok: true, data: [] });
  assert.deepEqual(await actions.loadSpeechHistory(), { ok: true, data: [] });

  currentUser = "amy";
  const amy = await actions.loadSpeechHistory();
  assert.ok(amy.ok);
  if (amy.ok) assert.deepEqual(amy.data.map((item) => item.text), ["Amy's note."]);
});

test("invalid input: blank text is refused and nothing is written", async () => {
  const result = await actions.recordSpeech({ text: "   ", voice: "Ava" });
  assert.deepEqual(result, { ok: false, error: "Type some text to read aloud." });
  assert.deepEqual(await actions.loadSpeechHistory(), { ok: true, data: [] });
});

test("invalid input: text over the limit is refused and nothing is written", async () => {
  const result = await actions.recordSpeech({ text: "a".repeat(4001), voice: "Ava" });
  assert.equal(result.ok, false);
  assert.deepEqual(await actions.loadSpeechHistory(), { ok: true, data: [] });
});

test("error path: a username that could escape the data folder is refused", async () => {
  currentUser = "../escape";
  const loaded = await actions.loadSpeechHistory();
  // The internal reason is logged on the server; the learner sees only the fixed message.
  assert.deepEqual(loaded, { ok: false, error: "Recent speech could not be loaded." });
  const saved = await actions.recordSpeech({ text: "Hi.", voice: "Ava" });
  assert.equal(saved.ok, false);
});

test("error path: a damaged history file is reported and is not overwritten", async () => {
  mkdirSync(path.join(dataRoot, "amy"), { recursive: true });
  writeFileSync(historyFile("amy"), "{ not json", "utf8");

  const loaded = await actions.loadSpeechHistory();
  assert.equal(loaded.ok, false);
  const saved = await actions.recordSpeech({ text: "Hi.", voice: "Ava" });
  assert.equal(saved.ok, false);
  assert.equal(readFileSync(historyFile("amy"), "utf8"), "{ not json");
});

test("signed out: the sign-in redirect from the identity check is passed on, not turned into an error", async () => {
  identityError = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/login;307;" });
  await assert.rejects(actions.loadSpeechHistory(), /NEXT_REDIRECT/);
  await assert.rejects(actions.recordSpeech({ text: "Hi.", voice: "Ava" }), /NEXT_REDIRECT/);
  await assert.rejects(actions.clearSpeechHistory(), /NEXT_REDIRECT/);
});
