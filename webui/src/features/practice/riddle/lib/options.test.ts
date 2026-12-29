// Checks that the form choices match the values the server accepts, and that "Random" comes first.
import test from "node:test";
import assert from "node:assert/strict";
import { cognitiveDomainOptions, difficultyLevelOptions, riddleTypeOptions } from "./options";
import { RANDOM_CHOICE, cognitiveDomains, difficultyLevels, riddleTypes } from "../types";

const valuesOf = (options: { value: string }[]) => options.map((option) => option.value);

const cases = [
  { name: "riddle types", options: riddleTypeOptions, presets: riddleTypes },
  { name: "cognitive domains", options: cognitiveDomainOptions, presets: cognitiveDomains },
  { name: "difficulty levels", options: difficultyLevelOptions, presets: difficultyLevels },
];

for (const { name, options, presets } of cases) {
  test(`${name}: "Random" is the first option`, () => {
    assert.equal(options[0].value, RANDOM_CHOICE);
  });

  test(`${name}: every preset has an option and nothing else is offered`, () => {
    const values = valuesOf(options).filter((value) => value !== RANDOM_CHOICE);
    assert.deepEqual([...values].sort(), [...presets].sort());
  });

  test(`${name}: option values are unique`, () => {
    const values = valuesOf(options);
    assert.equal(new Set(values).size, values.length);
  });
}
