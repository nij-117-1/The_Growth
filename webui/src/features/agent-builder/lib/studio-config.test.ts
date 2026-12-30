import assert from "node:assert/strict";
import test from "node:test";
import {
  changedFields,
  PROMPT_EXAMPLES,
  PROMPT_FIELDS,
  SKILL_EXAMPLES,
  SKILL_FIELDS,
  saveSummary,
  studioExportText,
} from "./studio-config";

test("saveSummary says why Save is off when nothing changed, and names the next version", () => {
  assert.equal(saveSummary(false, 3), "No changes yet. Edit a field to save version 3.");
});

test("saveSummary says what a save adds when there are changes", () => {
  assert.equal(saveSummary(true, 3), "Saving adds version 3. Earlier versions stay in the history.");
});

test("changedFields lists the labels of fields whose text differs, in field order", () => {
  const before = { name: "a-skill", description: "Use it", instructions: "Step 1" };
  const after = { name: "a-skill", description: "Use it for drafts", instructions: "Step 1\nStep 2" };
  assert.deepEqual(changedFields(before, after, SKILL_FIELDS), ["When to use it", "Instructions"]);
});

test("changedFields treats a missing key as empty text and reports nothing when equal", () => {
  assert.deepEqual(changedFields({ content: "" }, { content: "" }, PROMPT_FIELDS), []);
  assert.deepEqual(changedFields({}, { content: "Hi" }, PROMPT_FIELDS), ["Prompt"]);
});

test("a prompt exports its text unchanged", () => {
  assert.equal(studioExportText("prompt", { name: "Tone", description: "", content: "Be brief." }), "Be brief.");
});

test("a skill exports as SKILL.md with quoted front matter", () => {
  const text = studioExportText("skill", {
    name: "code-review",
    description: "Use when: reviewing \"diffs\"",
    instructions: "Check edge cases.",
  });
  assert.equal(
    text,
    '---\nname: "code-review"\ndescription: "Use when: reviewing \\"diffs\\""\n---\n\nCheck edge cases.\n',
  );
});

test("every built-in skill example has a valid-looking name and text", () => {
  for (const example of SKILL_EXAMPLES) {
    assert.match(example.body.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(example.body.description.length > 0 && example.body.description.length <= 500);
    assert.ok(example.body.instructions.length > 0);
  }
});

test("every built-in prompt example fits the prompt limits", () => {
  for (const example of PROMPT_EXAMPLES) {
    assert.ok(example.body.name.length >= 2 && example.body.name.length <= 80);
    assert.ok(example.body.description.length <= 500);
    assert.ok(example.body.content.length > 0);
  }
});
