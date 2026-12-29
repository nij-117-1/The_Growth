// src/features/practice/battleground/lib/options.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { RANDOM_CHOICE, battleDifficulties } from "../types";
import { combatStyleOptions, difficultyOptions, domainOptions, expertiseOptions } from "./options";

const lists = {
  difficulty: difficultyOptions,
  domain: domainOptions,
  expertise: expertiseOptions,
  combatStyle: combatStyleOptions,
} as const;

describe("form option lists", () => {
  for (const [name, options] of Object.entries(lists)) {
    it(`${name}: starts with Random so the model can choose (happy path)`, () => {
      assert.deepEqual(options[0], { value: RANDOM_CHOICE, label: "Random" });
    });

    it(`${name}: has unique values and non-empty labels (boundary)`, () => {
      const values = options.map((option) => option.value);
      assert.equal(new Set(values).size, values.length);
      for (const option of options) {
        assert.notEqual(option.label.trim(), "");
        assert.notEqual(option.value.trim(), "");
      }
    });
  }

  it("difficulty offers exactly the difficulties the schema accepts", () => {
    const values = difficultyOptions.map((option) => option.value);
    assert.deepEqual(values, [RANDOM_CHOICE, ...battleDifficulties]);
  });
});
