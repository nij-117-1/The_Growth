import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ARCHETYPE_PRESETS,
  RANDOM_VALUE,
  STATEMENT_LENGTH_GUIDE,
  resolvePreset,
  statementLengthOptions,
  withRandomOption,
} from "./options";
import { statementLengths } from "../types";

test("happy path: a picked preset is returned as it is", () => {
  assert.equal(resolvePreset("Stoic Philosopher", ARCHETYPE_PRESETS), "Stoic Philosopher");
});

test("random: the Random entry resolves to one of the presets", () => {
  const presets = ["one", "two", "three"];
  for (let i = 0; i < 50; i++) {
    assert.ok(presets.includes(resolvePreset(RANDOM_VALUE, presets)));
  }
});

test("random: a single preset is always chosen", () => {
  assert.equal(resolvePreset(RANDOM_VALUE, ["only"]), "only");
});

test("options: the Random entry comes first, then one entry per preset", () => {
  const options = withRandomOption(["A", "B"], "Random thing");
  assert.deepEqual(options, [
    { value: RANDOM_VALUE, label: "Random thing" },
    { value: "A", label: "A" },
    { value: "B", label: "B" },
  ]);
});

test("empty state: no presets leaves only the Random entry", () => {
  assert.deepEqual(withRandomOption([], "Random"), [{ value: RANDOM_VALUE, label: "Random" }]);
});

test("every statement length has a guide sentence and a dropdown entry", () => {
  const optionValues = statementLengthOptions.map((option) => option.value);
  assert.deepEqual([...optionValues].sort(), [...statementLengths].sort());
  for (const length of statementLengths) {
    assert.ok(STATEMENT_LENGTH_GUIDE[length], `missing guide for ${length}`);
  }
});
