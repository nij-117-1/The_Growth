/**
 * Run with: node /tmp/opencode/run-test.cjs src/features/learning/memory-questions/lib/options.test.ts (from webui/)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AUTO_COUNT,
  DEFAULT_QUESTION_TYPE,
  OTHER_QUESTION_TYPE,
  QUESTION_TYPE_OPTIONS,
  resolveCount,
  resolveQuestionType,
} from "./options";

test("auto resolves to null so the server lets the model choose", () => {
  assert.equal(resolveCount(AUTO_COUNT), null);
});

test("a fixed count resolves to that number", () => {
  for (const count of [3, 5, 8, 10] as const) {
    assert.equal(resolveCount(count), count);
  }
});

test("a chosen question type is sent as it is", () => {
  for (const option of QUESTION_TYPE_OPTIONS) {
    if (option.value === OTHER_QUESTION_TYPE) continue;
    assert.equal(resolveQuestionType(option.value, "ignored text"), option.value);
  }
  assert.equal(resolveQuestionType(DEFAULT_QUESTION_TYPE, ""), DEFAULT_QUESTION_TYPE);
});

test("Other sends the learner's own type, trimmed", () => {
  assert.equal(resolveQuestionType(OTHER_QUESTION_TYPE, "  Odd one out  "), "Odd one out");
});

test("Other with a blank description sends an empty type, which the server rejects", () => {
  assert.equal(resolveQuestionType(OTHER_QUESTION_TYPE, "   "), "");
});

test("the option list offers the default type and an Other choice", () => {
  const values = QUESTION_TYPE_OPTIONS.map((option) => option.value);
  assert.ok(values.includes(DEFAULT_QUESTION_TYPE));
  assert.ok(values.includes(OTHER_QUESTION_TYPE));
  assert.equal(new Set(values).size, values.length, "no duplicate types");
});
