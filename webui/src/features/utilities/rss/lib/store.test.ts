/**
 * Tests for the RSS feed store: each user's feed list is kept apart from every other user's,
 * a missing file reads as an empty list, damaged data is never overwritten, and invalid
 * entries are dropped. Uses the temporary DATA_DIR set by the test runner. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/utilities/rss/lib/store.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import type { RssFeedConfig } from "../types";
import { readFeeds, updateFeeds } from "./store";

const ALICE = "alice-example";
const BOB = "bob-example";

function feed(id: string, overrides: Partial<RssFeedConfig> = {}): RssFeedConfig {
  return {
    id,
    name: `Feed ${id}`,
    url: `https://${id}.example.com/feed.xml`,
    category: "News",
    enabled: true,
    refreshIntervalMinutes: 60,
    createdAt: "2026-12-01T09:00:00.000Z",
    updatedAt: "2026-12-01T09:00:00.000Z",
    ...overrides,
  };
}

test("a user with no saved feeds reads an empty list", async () => {
  assert.deepEqual(await readFeeds("empty-user-example"), []);
});

test("feeds saved by one user are not visible to another user", async () => {
  await updateFeeds(ALICE, (feeds) => ({ feeds: [...feeds, feed("a1")], result: undefined }));

  assert.deepEqual((await readFeeds(ALICE)).map((f) => f.id), ["a1"]);
  assert.deepEqual(await readFeeds(BOB), []);
});

test("a second user's save does not remove the first user's feeds", async () => {
  await updateFeeds(BOB, (feeds) => ({ feeds: [...feeds, feed("b1")], result: undefined }));

  assert.deepEqual((await readFeeds(ALICE)).map((f) => f.id), ["a1"]);
  assert.deepEqual((await readFeeds(BOB)).map((f) => f.id), ["b1"]);
});

test("updateFeeds returns the result of the change and stores the new list", async () => {
  const count = await updateFeeds(ALICE, (feeds) => ({
    feeds: [...feeds, feed("a2")],
    result: feeds.length + 1,
  }));

  assert.equal(count, 2);
  assert.deepEqual((await readFeeds(ALICE)).map((f) => f.id), ["a1", "a2"]);
});

test("a change that throws writes nothing", async () => {
  await assert.rejects(
    updateFeeds(ALICE, () => {
      throw new Error("refused");
    }),
    /refused/,
  );
  assert.deepEqual((await readFeeds(ALICE)).map((f) => f.id), ["a1", "a2"]);
});

test("invalid entries in the saved list are dropped on read", async () => {
  const user = "dirty-user-example";
  await writeUserData(user, "rss-feeds", [
    feed("good"),
    { id: "bad", name: "", url: "not a url", category: "" },
    "not an object",
  ]);

  assert.deepEqual((await readFeeds(user)).map((f) => f.id), ["good"]);
});

test("a damaged saved file throws instead of reading as empty", async () => {
  const user = "damaged-user-example";
  await writeUserData(user, "rss-feeds", { not: "a list" });

  await assert.rejects(readFeeds(user), /not a list/);
});

test("usernames that could escape the user folder are rejected", async () => {
  await assert.rejects(readFeeds("../escape"), /Invalid username/);
  await assert.rejects(updateFeeds("..", (feeds) => ({ feeds, result: undefined })), /Invalid username/);
});

test("the feed list is stored under the user's own folder, not in a shared file", async () => {
  const dataDir = process.env.DATA_DIR ?? "";
  const userFile = `${dataDir}/user-data/${ALICE}/rss-feeds.json`;
  const text = await fs.readFile(userFile, "utf8");
  assert.equal(JSON.parse(text).length, 2);
});
