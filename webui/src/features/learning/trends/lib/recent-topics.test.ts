// src/features/learning/trends/lib/recent-topics.test.ts
/** Run: node -e "require('jiti')(process.cwd())('./src/features/learning/trends/lib/recent-topics.test.ts')" from webui/ */
import { test } from "node:test";
import assert from "node:assert/strict";
import { recentTopics } from "./recent-topics";

const entry = (topic: string) => ({ form: { topic } });

test("keeps the newest first and drops repeats, ignoring case and extra spaces", () => {
  const topics = recentTopics(
    [entry("Renewable energy"), entry("  cybersecurity "), entry("renewable   ENERGY"), entry("AI")],
    4,
  );
  assert.deepEqual(topics, ["Renewable energy", "cybersecurity", "AI"]);
});

test("skips blank topics and stops at the limit", () => {
  const topics = recentTopics([entry(""), entry("   "), entry("A"), entry("B"), entry("C")], 2);
  assert.deepEqual(topics, ["A", "B"]);
});

test("returns nothing when there is no history", () => {
  assert.deepEqual(recentTopics([], 4), []);
});
