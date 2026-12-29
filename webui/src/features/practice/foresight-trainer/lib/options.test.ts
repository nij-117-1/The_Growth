// src/features/practice/foresight-trainer/lib/options.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { RANDOM_CHOICE, difficultyLevels, sceneCountChoices, stakesLevels } from "../types";
import {
  difficultyHelp,
  difficultyOptions,
  roleOptions,
  sceneCountOptions,
  settingOptions,
  stakesHelp,
  stakesOptions,
  themeOptions,
} from "./options";

const lists = {
  role: roleOptions,
  theme: themeOptions,
  setting: settingOptions,
  difficulty: difficultyOptions,
  stakes: stakesOptions,
  sceneCount: sceneCountOptions,
};

describe("option lists", () => {
  for (const [name, list] of Object.entries(lists)) {
    it(`${name}: starts with Random and has unique values (happy path)`, () => {
      assert.deepEqual(list[0], expectedRandom(name));
      const values = list.map((option) => option.value);
      assert.equal(new Set(values).size, values.length, "duplicate value");
    });
  }

  it("difficulty values are exactly the fixed levels plus random (boundary)", () => {
    assert.deepEqual(difficultyOptions.map((o) => o.value), [RANDOM_CHOICE, ...difficultyLevels]);
  });

  it("stakes values are exactly the fixed levels plus random (boundary)", () => {
    assert.deepEqual(stakesOptions.map((o) => o.value), [RANDOM_CHOICE, ...stakesLevels]);
  });

  it("scene count values match the choices the schema accepts", () => {
    assert.deepEqual(sceneCountOptions.map((o) => o.value), [...sceneCountChoices]);
  });
});

describe("help text", () => {
  it("explains every fixed difficulty level and the random choice", () => {
    for (const level of [RANDOM_CHOICE, ...difficultyLevels]) {
      assert.ok(difficultyHelp[level]?.length > 0, `missing help for ${level}`);
    }
  });

  it("explains every fixed stakes level and the random choice", () => {
    for (const level of [RANDOM_CHOICE, ...stakesLevels]) {
      assert.ok(stakesHelp[level]?.length > 0, `missing help for ${level}`);
    }
  });

  it("has no help for an option that does not exist (invalid input)", () => {
    assert.equal(difficultyHelp["expert"], undefined);
    assert.equal(stakesHelp["extreme"], undefined);
  });
});

function expectedRandom(name: string) {
  if (name === "sceneCount") return { value: RANDOM_CHOICE, label: "Random (3 to 6)" };
  return { value: RANDOM_CHOICE, label: "Random" };
}
