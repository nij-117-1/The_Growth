// src/features/notes/lib/templates.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { NOTE_TEMPLATES } from "./templates";

test("every starting template has a name, a hint and a real example line", () => {
  assert.equal(NOTE_TEMPLATES.length, 3);
  for (const template of NOTE_TEMPLATES) {
    assert.ok(template.name.trim().length > 0, `${template.id} needs a name`);
    assert.ok(template.hint.trim().length > 0, `${template.id} needs a hint`);
    assert.ok(template.example.trim().length > 0, `${template.id} needs an example`);
  }
});

test("template ids are unique and bodies are non-empty Markdown", () => {
  const ids = new Set(NOTE_TEMPLATES.map((t) => t.id));
  assert.equal(ids.size, NOTE_TEMPLATES.length);
  for (const template of NOTE_TEMPLATES) {
    assert.match(template.body("2026-12-30"), /\S/);
  }
});
