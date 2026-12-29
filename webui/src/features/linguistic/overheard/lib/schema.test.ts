import { test } from "node:test";
import assert from "node:assert/strict";
import { PLACES } from "../../shared/places";
import { ANY_SETTING, OverheardFormSchema, OverheardResultSchema, overheardOutputSchema } from "./schema";

const validLine = { speaker: "Announcer", text: "Platform two", reading: "", translation: "Platform two" };

const validOutput = {
  lines: [validLine],
  question: "What should the learner do?",
  correct_answer: "Go to platform two",
  wrong_answers: ["Wait here", "Buy a ticket"],
  key_phrase: "Platform two",
  key_phrase_reading: "",
  key_phrase_meaning: "platform two",
  explanation: "The announcement gives the platform.",
};

const validResult = {
  ...validOutput,
  correct_answer: undefined,
  wrong_answers: undefined,
  id: "seed-1",
  place: "transport",
  target_language: "English",
  options: ["Go to platform two", "Wait here"],
  answer: "Go to platform two",
};

test("the form accepts Random and every known place, and nothing else", () => {
  assert.equal(OverheardFormSchema.parse({ setting: ANY_SETTING }).setting, "random");
  for (const place of PLACES) {
    assert.equal(OverheardFormSchema.parse({ setting: place.id }).setting, place.id);
  }
  const invalid = ["", "Cafe", "unknown", "__proto__", "toString", 1, null, undefined];
  for (const setting of invalid) {
    assert.equal(OverheardFormSchema.safeParse({ setting }).success, false, `setting ${JSON.stringify(setting)}`);
  }
});

test("the model output needs one line, a question, a correct answer and at least two wrong ones", () => {
  assert.equal(overheardOutputSchema.safeParse(validOutput).success, true);
  const broken: Array<[string, unknown]> = [
    ["no lines", { ...validOutput, lines: [] }],
    ["empty line text", { ...validOutput, lines: [{ ...validLine, text: "" }] }],
    ["one wrong answer", { ...validOutput, wrong_answers: ["Wait here"] }],
    ["empty key phrase", { ...validOutput, key_phrase: "" }],
    ["missing explanation", { ...validOutput, explanation: undefined }],
  ];
  for (const [name, value] of broken) {
    assert.equal(overheardOutputSchema.safeParse(value).success, false, name);
  }
});

test("a saved result keeps the shown options and drops the answer key lists", () => {
  const parsed = OverheardResultSchema.parse({
    ...validOutput,
    id: "seed-1",
    place: "transport",
    target_language: "English",
    options: ["Go to platform two", "Wait here"],
    answer: "Go to platform two",
  });
  assert.equal("correct_answer" in parsed, false);
  assert.equal("wrong_answers" in parsed, false);
  assert.deepEqual(parsed.options, ["Go to platform two", "Wait here"]);
});

test("a saved result needs at least two options and an answer", () => {
  const base = { ...validResult, correct_answer: undefined, wrong_answers: undefined };
  assert.equal(OverheardResultSchema.safeParse({ ...base, options: ["Only one"] }).success, false);
  assert.equal(OverheardResultSchema.safeParse({ ...base, answer: undefined }).success, false);
  assert.equal(OverheardResultSchema.safeParse({ ...base, id: undefined }).success, false);
});
