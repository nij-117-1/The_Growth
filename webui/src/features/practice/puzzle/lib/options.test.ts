// Checks that the form options match the presets the server accepts, so a choice is never rejected.
import test from "node:test";
import assert from "node:assert/strict";
import { cognitiveDomainOptions, difficultyLevelOptions, puzzleTypeOptions } from "./options";
import { RANDOM_CHOICE, cognitiveDomains, difficultyLevels, puzzleTypes } from "../types";

const cases = [
  { name: "puzzle type", options: puzzleTypeOptions, presets: puzzleTypes },
  { name: "cognitive domain", options: cognitiveDomainOptions, presets: cognitiveDomains },
  { name: "difficulty level", options: difficultyLevelOptions, presets: difficultyLevels },
];

for (const { name, options, presets } of cases) {
  test(`${name} options: the first option is Random`, () => {
    assert.deepEqual(options[0], { value: RANDOM_CHOICE, label: "Random" });
  });

  test(`${name} options: every preset is offered exactly once, in order`, () => {
    const values = options.map((option) => option.value).filter((value) => value !== RANDOM_CHOICE);
    assert.deepEqual(values, [...presets]);
  });

  test(`${name} options: values are unique and labels are non-empty`, () => {
    const values = options.map((option) => option.value);
    assert.equal(new Set(values).size, values.length);
    assert.ok(options.every((option) => option.label.trim().length > 0));
  });
}
