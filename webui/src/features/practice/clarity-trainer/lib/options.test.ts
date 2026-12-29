import { test } from "node:test";
import assert from "node:assert/strict";
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import {
  audienceOptions,
  categoryOptions,
  channelOptions,
  difficultyOptions,
  stakesOptions,
  timeLimitOptions,
  toneOptions,
} from "./options";
import {
  scenarioAudiences,
  scenarioCategories,
  scenarioChannels,
  scenarioDifficulties,
  scenarioStakes,
  scenarioTimeLimits,
  scenarioTones,
  RANDOM_CHOICE,
} from "../types";

const values = (options: FieldOption[]) => options.map((option) => option.value);
const withoutRandom = (options: FieldOption[]) => values(options).filter((value) => value !== RANDOM_CHOICE);

const lists: [string, FieldOption[]][] = [
  ["difficulty", difficultyOptions],
  ["category", categoryOptions],
  ["audience", audienceOptions],
  ["channel", channelOptions],
  ["tone", toneOptions],
  ["stakes", stakesOptions],
  ["time limit", timeLimitOptions],
];

test("every option list starts with Random, the model's choice", () => {
  for (const [name, options] of lists) {
    assert.equal(options[0].value, RANDOM_CHOICE, name);
  }
});

test("every option value is unique within its list", () => {
  for (const [name, options] of lists) {
    assert.equal(new Set(values(options)).size, options.length, name);
  }
});

test("preset values match the schema enums the server accepts", () => {
  assert.deepEqual(withoutRandom(difficultyOptions), [...scenarioDifficulties]);
  assert.deepEqual(withoutRandom(categoryOptions), [...scenarioCategories]);
  assert.deepEqual(withoutRandom(audienceOptions), [...scenarioAudiences]);
  assert.deepEqual(withoutRandom(channelOptions), [...scenarioChannels]);
  assert.deepEqual(withoutRandom(toneOptions), [...scenarioTones]);
  assert.deepEqual(withoutRandom(stakesOptions), [...scenarioStakes]);
});

test("time limit values are the seconds the server accepts", () => {
  assert.deepEqual(withoutRandom(timeLimitOptions).map(Number), [...scenarioTimeLimits]);
});

test("every option has a non-empty label", () => {
  for (const [name, options] of lists) {
    for (const option of options) {
      assert.ok(option.label.trim().length > 0, `${name}: ${option.value}`);
    }
  }
});
