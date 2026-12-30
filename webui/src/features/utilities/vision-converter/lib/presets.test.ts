import { test } from "node:test";
import assert from "node:assert/strict";
import { INSTRUCTION_PRESETS, presetFor } from "./presets";
import { DEFAULT_INSTRUCTION, INSTRUCTION_MAX } from "./validate";

test("presetFor: the default instruction is the Whole image preset", () => {
  assert.equal(presetFor(DEFAULT_INSTRUCTION)?.id, "whole");
});

test("presetFor: ignores spaces around a preset's text", () => {
  const tables = INSTRUCTION_PRESETS.find((preset) => preset.id === "tables");
  assert.ok(tables);
  assert.equal(presetFor(`  ${tables.instruction}\n`)?.id, "tables");
});

test("presetFor: a hand-typed instruction matches no preset", () => {
  assert.equal(presetFor("Extract the fake price table only."), null);
  assert.equal(presetFor(""), null);
});

test("presets: ids are unique and every instruction fits the input limit", () => {
  const ids = INSTRUCTION_PRESETS.map((preset) => preset.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const preset of INSTRUCTION_PRESETS) {
    assert.ok(preset.label.length > 0);
    assert.ok(preset.instruction.length <= INSTRUCTION_MAX, `${preset.id} is too long`);
  }
});
