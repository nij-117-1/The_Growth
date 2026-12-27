import assert from "node:assert/strict";
import { test } from "node:test";
import { applyShape, MAX_STORIES, readStories, ShapeSchema, upsertStory, type Story } from "./schema";

const input = { title: "Flood", scene: "", problem: "", turn: "", point: "" };

test("add, edit and limit", () => {
  const added = upsertStory([], input, null, "a", "now");
  const edited = upsertStory([{ ...added[0], told: [{ id: "t", day: "d", reaction: "" }] }], { ...input, title: "New" }, "a", "b", "later");
  assert.equal(edited[0].title, "New");
  assert.equal(edited[0].told.length, 1);
  assert.throws(() => upsertStory(new Array<Story>(MAX_STORIES).fill(added[0]), input, null, "c", "now"));
});

test("a shape suggestion changes only the four parts", () => {
  const mine = { title: "Flood", scene: "a", problem: "b", turn: "c", point: "d" };
  const next = applyShape(mine, { scene: "A", problem: "B", turn: "C", point: "D" });
  assert.deepEqual(next, { title: "Flood", scene: "A", problem: "B", turn: "C", point: "D" });
});

test("a shape reply is checked before it is used", () => {
  assert.equal(ShapeSchema.safeParse({ scene: "", problem: "", turn: "", point: "", what_changed: "Nothing to change." }).success, true);
  assert.equal(ShapeSchema.safeParse({ scene: "x".repeat(1001), problem: "", turn: "", point: "", what_changed: "" }).success, false);
});

test("damaged entries are dropped", () => {
  assert.equal(readStories([{ id: 1 }, ...upsertStory([], input, null, "a", "now")]).length, 1);
  assert.deepEqual(readStories(null), []);
});
