// src/features/ai/lib/speech-cache.test.ts
import assert from "node:assert/strict";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { pruneSpeechCache, readCachedSpeech, SPEECH_CACHE_TTL_MS, writeCachedSpeech } from "./speech-cache";

let dir = "";
const previous = process.env.DATA_DIR;

before(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "speech-cache-"));
  process.env.DATA_DIR = dir;
});

after(async () => {
  if (previous === undefined) delete process.env.DATA_DIR;
  else process.env.DATA_DIR = previous;
  await rm(dir, { recursive: true, force: true });
});

const key = { username: "asha", baseUrl: "https://tts.test/v1", model: "m", voice: "v", text: "hello" };
// Bytes include a newline to check that only the first line is read as the content type.
const clip = { bytes: Buffer.from([1, 10, 2, 0, 255]), mimeType: "audio/wav" };

test("returns the saved clip for the same request only", async () => {
  await writeCachedSpeech(key, clip);
  assert.deepEqual(await readCachedSpeech(key), clip);
  for (const change of [{ username: "ben" }, { baseUrl: "x" }, { model: "x" }, { voice: "x" }, { text: "Hello" }]) {
    assert.equal(await readCachedSpeech({ ...key, ...change }), null);
  }
});

test("expires 24 hours after the last play", async () => {
  const start = Date.now();
  await writeCachedSpeech(key, clip, start);
  const later = start + SPEECH_CACHE_TTL_MS - 1000;
  assert.ok(await readCachedSpeech(key, later));
  assert.ok(await readCachedSpeech(key, later + SPEECH_CACHE_TTL_MS - 1000));
  assert.equal(await readCachedSpeech(key, later + 3 * SPEECH_CACHE_TTL_MS), null);
});

test("removes the least recently played clip when over the size cap", async () => {
  const start = Date.now();
  const user = { ...key, username: "cap" };
  await writeCachedSpeech({ ...user, text: "old" }, clip, start - 2000);
  await writeCachedSpeech({ ...user, text: "new" }, clip, start - 1000);
  const root = path.join(dir, "speech-cache");
  for (const folder of await readdir(root)) await pruneSpeechCache(path.join(root, folder), start, 20);
  assert.equal(await readCachedSpeech({ ...user, text: "old" }, start), null);
  assert.ok(await readCachedSpeech({ ...user, text: "new" }, start));
});
