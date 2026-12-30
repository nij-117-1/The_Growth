// src/features/practice/visual-feedback/lib/loop.test.ts
/**
 * Tests for the practice loop cards. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/visual-feedback/lib/loop.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { VisualFeedbackEntry } from "../types";
import { skillProgress } from "./loop";
import { rubricForKind } from "./rubrics";

function entry(over: Partial<VisualFeedbackEntry> & { ratings?: number[] } = {}): VisualFeedbackEntry {
  const { ratings = [3, 3, 3, 3, 3], ...rest } = over;
  const rubric = rubricForKind("creative");
  return {
    id: "e1",
    createdAt: "2026-01-01T00:00:00.000Z",
    skill: "Figure drawing",
    focus: "",
    level: "beginner",
    kind: "creative",
    rubricId: "creative",
    overall: "A sketch.",
    criteria: rubric.criteria.map((c, i) => ({ key: c.key, label: c.label, observation: "ok", rating: ratings[i] ?? 3 })),
    strengths: ["a"],
    fixes: ["fix one", "fix two", "fix three", "fix four"],
    drill: "d",
    cannotTell: "e",
    ...rest,
  };
}

test("no entries give no cards", () => {
  assert.deepEqual(skillProgress([]), []);
});

test("one card per skill, newest first, with the count of that skill", () => {
  const cards = skillProgress([
    entry({ id: "a", skill: "Figure drawing", createdAt: "2026-01-01T00:00:00.000Z" }),
    entry({ id: "b", skill: "Hatching", createdAt: "2026-01-03T00:00:00.000Z" }),
    entry({ id: "c", skill: "figure  drawing", createdAt: "2026-01-04T00:00:00.000Z" }),
  ]);
  assert.deepEqual(
    cards.map((card) => [card.skill, card.count, card.latest.id]),
    [
      ["figure  drawing", 2, "c"],
      ["Hatching", 1, "b"],
    ],
  );
});

test("change is the latest average minus the previous attempt at the same skill and rubric", () => {
  const [card] = skillProgress([
    entry({ id: "old", createdAt: "2026-01-01T00:00:00.000Z", ratings: [2, 2, 2, 2, 2] }),
    entry({ id: "new", createdAt: "2026-01-05T00:00:00.000Z", ratings: [4, 3, 4, 3, 4] }),
  ]);
  assert.equal(card.latestAverage, 3.6);
  assert.equal(card.change, 1.6);
});

test("change is null when there is no earlier attempt, or the rubric differs", () => {
  const [solo] = skillProgress([entry({ id: "only" })]);
  assert.equal(solo.change, null);

  const [other] = skillProgress([
    entry({ id: "old", createdAt: "2026-01-01T00:00:00.000Z", rubricId: "generic" }),
    entry({ id: "new", createdAt: "2026-01-05T00:00:00.000Z", rubricId: "creative" }),
  ]);
  assert.equal(other.change, null);
});

test("fixes are the first three of the latest critique", () => {
  const [card] = skillProgress([entry({ id: "a" })]);
  assert.deepEqual(card.fixes, ["fix one", "fix two", "fix three"]);
});

test("limit caps the number of cards", () => {
  const entries = ["A", "B", "C", "D", "E"].map((skill, index) =>
    entry({ id: skill, skill, createdAt: `2026-01-0${index + 1}T00:00:00.000Z` }),
  );
  assert.equal(skillProgress(entries, 2).length, 2);
  assert.equal(skillProgress(entries).length, 4);
});
