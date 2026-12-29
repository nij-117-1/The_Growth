import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import {
  difficultyHelp,
  difficultyOptions,
  industryOptions,
  learningFocusHelp,
  learningFocusOptions,
  narrativeArcOptions,
  roleOptions,
} from "./options";

const lists: [string, FieldOption[]][] = [
  ["learningFocusOptions", learningFocusOptions],
  ["difficultyOptions", difficultyOptions],
  ["roleOptions", roleOptions],
  ["narrativeArcOptions", narrativeArcOptions],
  ["industryOptions", industryOptions],
];

describe("form option lists", () => {
  for (const [name, options] of lists) {
    test(`${name} starts with Random and has no duplicate values`, () => {
      assert.equal(options[0]?.value, "random");
      const values = options.map((option) => option.value);
      assert.equal(new Set(values).size, values.length);
    });

    test(`${name} has a non-empty label for every option`, () => {
      for (const option of options) {
        assert.ok(option.label.trim().length > 0, `empty label for ${option.value}`);
      }
    });
  }
});

test("every focus preset except Random has a help line", () => {
  for (const option of learningFocusOptions) {
    if (option.value === "random") continue;
    assert.ok(learningFocusHelp[option.value], `missing help for ${option.value}`);
  }
});

test("every difficulty preset has a help line", () => {
  for (const option of difficultyOptions) {
    assert.ok(difficultyHelp[option.value], `missing help for ${option.value}`);
  }
});

test("help text is only given for values that exist in the list", () => {
  const focusValues = new Set(learningFocusOptions.map((option) => option.value));
  for (const key of Object.keys(learningFocusHelp)) assert.ok(focusValues.has(key), `unknown focus ${key}`);
  const difficultyValues = new Set(difficultyOptions.map((option) => option.value));
  for (const key of Object.keys(difficultyHelp)) assert.ok(difficultyValues.has(key), `unknown difficulty ${key}`);
});

test("the Random option is the only option with the value random", () => {
  for (const [name, options] of lists) {
    assert.equal(options.filter((option) => option.value === "random").length, 1, name);
  }
});
