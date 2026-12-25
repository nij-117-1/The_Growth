import { test } from "node:test";
import assert from "node:assert/strict";
import { addMistake, addPractice, memoryFor, readMemory } from "./memory";

const now = new Date("2026-01-01T00:00:00Z");
const mistake = { wrong: "a", right: "Bonjour", note: "hello", activity: "roleplay" };

test("a repeated mistake raises its count instead of adding a row", () => {
  const once = addMistake(readMemory(null), "French", mistake, now);
  const twice = addMistake(once, "french", { ...mistake, right: "bonjour " }, now);
  assert.equal(twice.mistakes.length, 1);
  assert.equal(twice.mistakes[0].count, 2);
});

test("memoryFor keeps one language", () => {
  let memory = addPractice(readMemory({}), "French", { activity: "situation", topic: "cafe" }, now);
  memory = addPractice(memory, "German", { activity: "situation", topic: "cafe" }, now);
  assert.equal(memoryFor(memory, "french").practice.length, 1);
});

test("damaged entries are dropped", () => {
  assert.deepEqual(readMemory({ mistakes: [{ right: 1 }], practice: "x" }), { mistakes: [], practice: [] });
});
