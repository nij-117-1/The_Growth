// src/features/tools/tasks/lib/composer.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveFields } from "./composer";
import { parseQuickAdd } from "./quick-add";

const NOW = new Date(2026, 11, 28);
const parse = (text: string) => parseQuickAdd(text, { today: NOW, projects: [], labels: [], repeats: true });

test("a pick beats the text, and the text beats the list default", () => {
  const defaults = { dueDate: "2026-12-28" };
  assert.equal(resolveFields(parse("Pay"), {}, defaults, NOW).dueDate, "2026-12-28");
  assert.equal(resolveFields(parse("Pay tomorrow"), {}, defaults, NOW).dueDate, "2026-12-29");
  assert.equal(resolveFields(parse("Pay tomorrow"), { dueDate: null }, defaults, NOW).dueDate, null);
  assert.equal(resolveFields(parse("Pay p1"), { priority: 3 }, defaults, NOW).priority, 3);
});

test("a repeat without a date starts today", () => {
  assert.equal(resolveFields(parse("Stretch every day"), {}, {}, NOW).dueDate, "2026-12-28");
});
