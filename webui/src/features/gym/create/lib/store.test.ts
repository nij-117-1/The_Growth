// Per-user storage for "Try it this week". Each run uses its own temp USER_DATA_DIR, so no real data is read or changed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { readTries, updateTries } from "./store";
import { MAX_TRIES, type Try } from "./tries";

const dataRoot = mkdtempSync(path.join(tmpdir(), "gym-tries-user-data-"));
process.env.USER_DATA_DIR = dataRoot;

let seq = 0;
/** A fresh username per test, so tests never share files. */
const user = (name: string) => `${name}-${++seq}`;

const item = (id: string, idea = `Idea ${id}`): Try => ({ id, at: "2026-12-27T10:00:00.000Z", idea, happened: "" });

test("a new user has no tries", async () => {
  assert.deepEqual(await readTries(user("empty")), []);
});

test("tries are stored per user and never leak to another user", async () => {
  const alice = user("alice");
  const bob = user("bob");
  await updateTries(alice, () => [item("a1", "Soup for one")]);
  assert.deepEqual((await readTries(alice)).map((t) => t.id), ["a1"]);
  assert.deepEqual(await readTries(bob), []);
  await updateTries(bob, (list) => [item("b1"), ...list]);
  assert.deepEqual((await readTries(alice)).map((t) => t.id), ["a1"]);
  assert.deepEqual((await readTries(bob)).map((t) => t.id), ["b1"]);
});

test("an update sees the stored list and can change one entry", async () => {
  const name = user("edit");
  await updateTries(name, () => [item("x1")]);
  await updateTries(name, (list) => list.map((t) => (t.id === "x1" ? { ...t, happened: "It worked" } : t)));
  assert.equal((await readTries(name))[0].happened, "It worked");
});

test("boundary: the stored list never grows past MAX_TRIES", async () => {
  const name = user("cap");
  const many = Array.from({ length: MAX_TRIES + 5 }, (_, i) => item(String(i)));
  await updateTries(name, () => many);
  assert.equal((await readTries(name)).length, MAX_TRIES);
});

test("error path: a damaged file is not overwritten by an update", async () => {
  const name = user("damaged");
  const file = path.join(dataRoot, name, "gym.tries.json");
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, "{not json", "utf8");
  await assert.rejects(updateTries(name, () => [item("new")]));
  assert.equal(await fs.readFile(file, "utf8"), "{not json");
});

test("error path: an invalid username is refused", async () => {
  await assert.rejects(readTries("../escape"));
  await assert.rejects(updateTries("", () => []));
});
