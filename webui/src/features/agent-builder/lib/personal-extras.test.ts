import assert from "node:assert/strict";
import { test } from "node:test";
import { createPersonal, EMPTY_PERSONAL_DRAFT, normalizePersonalAgents } from "./personal-model";

const draft = {
  ...EMPTY_PERSONAL_DRAFT,
  name: "Tutor",
  diagram: true,
  keyConcepts: true,
  builtInCards: ["show_quiz", "show_quiz", "delete_everything"] as never,
  followUps: [{ label: "", message: "Quiz me" }, { label: "", message: "" }],
};

test("keeps known cards and filled follow-ups, and reads them back", () => {
  const saved = createPersonal(draft, "my-1", "2027-01-02T00:00:00.000Z");
  assert.deepEqual(saved.builtInCards, ["show_quiz"]);
  assert.deepEqual(saved.followUps, [{ label: "Quiz me", message: "Quiz me" }]);
  assert.deepEqual(normalizePersonalAgents([saved])[0], saved);
});

test("a persona keeps no cards or diagrams", () => {
  const saved = createPersonal({ ...draft, persona: true }, "my-2", "2027-01-02T00:00:00.000Z");
  assert.deepEqual([saved.builtInCards, saved.cards, saved.diagram], [[], [], false]);
});
