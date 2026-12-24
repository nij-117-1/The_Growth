// src/features/learning/sessions-hub/lib/hub-items.test.ts
/**
 * Plain-Node checks for the Sessions hub mapping. Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/sessions-hub/lib/hub-items.test.ts')"
 */
import assert from "node:assert/strict";
import { conversationItems, courseItems, pathItems, skillTreeItems, sortNewestFirst } from "./hub-items";

// Each feature maps to its own link and tool tag.
{
  const [tree] = skillTreeItems([
    { id: "t1", topic: "Chess", updated_at: "2026-01-02T00:00:00.000Z", level_count: 3, root_skill_count: 5 },
  ]);
  assert.equal(tree.tool, "skill-architect");
  assert.equal(tree.key, "skill-architect:t1");
  assert.equal(tree.href, "/learning/skill-architect/t1");
  assert.equal(tree.detail, "3 levels · 5 root skills");

  const [path] = pathItems([{ id: "p 1", title: "Chess path", updatedAt: "2026-01-03T00:00:00.000Z", hasPlan: false }]);
  assert.equal(path.tool, "one-percent");
  assert.equal(path.href, "/learning/how-to-be-1-percent?session=p%201");
  assert.equal(path.detail, "No plan yet");

  const [course] = courseItems([{ id: "c1", name: "Session 1", updatedAt: "2026-01-04T00:00:00.000Z" }]);
  assert.equal(course.tool, "course-builder");
  assert.equal(course.href, "/learning/course-builder?session=c1");
}

// Ids are encoded, so a crafted id cannot change the path or add query parameters.
{
  const [tree] = skillTreeItems([
    { id: "../x?y", topic: "T", updated_at: "2026-01-01T00:00:00.000Z", level_count: 1, root_skill_count: 1 },
  ]);
  assert.equal(tree.href, "/learning/skill-architect/..%2Fx%3Fy");
}

// Explainer conversations open the Explain page on their tab, with the session.
{
  const [quick] = conversationItems("quick-explain", "explain", [
    { id: "e 1", name: "Session 1", updatedAt: "2026-01-05T00:00:00.000Z" },
  ]);
  assert.equal(quick.tool, "quick-explain");
  assert.equal(quick.key, "quick-explain:e 1");
  assert.equal(quick.href, "/learning/explainer?tool=explain&session=e%201");
  assert.equal(quick.detail, "Conversation");

  const [bridge] = conversationItems("conceptual-bridge", "conceptual-bridge", [
    { id: "b1", name: "Session 1", updatedAt: "2026-01-05T00:00:00.000Z" },
  ]);
  assert.equal(bridge.href, "/learning/explainer?tool=conceptual-bridge&session=b1");
}

// Mixed features sort newest first across tools.
{
  const sorted = sortNewestFirst([
    ...skillTreeItems([{ id: "a", topic: "A", updated_at: "2026-01-01T00:00:00.000Z", level_count: 1, root_skill_count: 1 }]),
    ...courseItems([{ id: "b", name: "B", updatedAt: "2026-03-01T00:00:00.000Z" }]),
    ...pathItems([{ id: "c", title: "C", updatedAt: "2026-02-01T00:00:00.000Z", hasPlan: true }]),
  ]);
  assert.deepEqual(
    sorted.map((item) => item.id),
    ["b", "c", "a"]
  );
}

console.log("hub-items.test.ts: all checks passed");
