import assert from "node:assert/strict";
import { test } from "node:test";
import { chatFields, cleanStartForm, formSubmission, initialValues, missingFields, startFormProblem, type FormField } from "./start-form";

const form: FormField[] = [
  { key: "topic", label: "What is it about?", type: "long", required: true },
  { key: "platform", label: "Platform", type: "select", options: ["X", "LinkedIn"], defaultValue: "LinkedIn" },
  { key: "voice", label: "Your voice", type: "long", keep: true },
];

test("a form is cleaned: unlabelled fields dropped, keys made and kept unique", () => {
  const cleaned = cleanStartForm([{ label: "Topic" }, { label: "Topic", type: "nope" }, { label: " " }, null]);
  assert.deepEqual(cleaned.map((field) => [field.key, field.type]), [["topic", "short"], ["topic_2", "short"]]);
  assert.deepEqual(cleanStartForm("x"), []);
  assert.deepEqual(cleanStartForm(form), form);
});

test("problems are named", () => {
  assert.equal(startFormProblem(form), null);
  assert.match(startFormProblem([{ label: "" }]) ?? "", /label/);
  assert.match(startFormProblem([{ label: "Pick", type: "select", options: ["a"] }]) ?? "", /two choices/);
  assert.match(startFormProblem([{ label: "A" }, { label: "a" }]) ?? "", /different/);
});

test("answers become the first message, and kept ones become settings", () => {
  assert.deepEqual(formSubmission(form, { topic: "Testing", platform: "X", voice: " Dry " }), {
    message: "What is it about?\nTesting\n\nPlatform: X",
    settings: { voice: "Dry" },
  });
  assert.equal(formSubmission(form, {}).message, "Please start.");
  assert.deepEqual(chatFields(undefined, form)?.map((field) => field.key), ["voice"]);
  assert.equal(chatFields(undefined, []), undefined);
});

test("last answers come back, except a choice that was removed", () => {
  assert.equal(initialValues(form, { platform: "X" }).platform, "X");
  assert.equal(initialValues(form, { platform: "Gone" }).platform, "LinkedIn");
  assert.deepEqual(missingFields(form, initialValues(form)).map((field) => field.key), ["topic"]);
});
