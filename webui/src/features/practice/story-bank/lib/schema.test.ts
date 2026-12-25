import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_STORIES, readStories, upsertStory, type Story } from "./schema";

const input = { title: "Flood", scene: "", problem: "", turn: "", point: "" };

test("add, edit and limit", () => {
  const added = upsertStory([], input, null, "a", "now");
  const edited = upsertStory([{ ...added[0], told: [{ id: "t", day: "d", reaction: "" }] }], { ...input, title: "New" }, "a", "b", "later");
  assert.equal(edited[0].title, "New");
  assert.equal(edited[0].told.length, 1);
  assert.throws(() => upsertStory(new Array<Story>(MAX_STORIES).fill(added[0]), input, null, "c", "now"));
});

test("damaged entries are dropped", () => {
  assert.equal(readStories([{ id: 1 }, ...upsertStory([], input, null, "a", "now")]).length, 1);
  assert.deepEqual(readStories(null), []);
});
