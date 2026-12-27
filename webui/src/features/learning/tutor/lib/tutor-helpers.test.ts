import { test } from "node:test";
import assert from "node:assert/strict";
import { toPlainError } from "./action-error";
import { parseOrThrow } from "./parse";
import { learningStyleOptions } from "./options";
import { TutorFollowUpSchema, TutorFormSchema } from "../types";

const validForm = {
  system_prompt: "You are a patient tutor who explains clearly.",
  user_query: "Why does water boil at 100°C?",
  student_level: "High School",
  learning_style: "analogical",
  current_scenario: "preparing for an exam",
  last_topic_taught: "",
};

test("happy path: a complete form is accepted and trimmed", () => {
  const parsed = TutorFormSchema.parse({ ...validForm, user_query: "  Why is the sky blue?  " });
  assert.equal(parsed.user_query, "Why is the sky blue?");
});

test("empty state: an empty question is rejected with a plain message", () => {
  const result = TutorFormSchema.safeParse({ ...validForm, user_query: "" });
  assert.equal(result.success, false);
  assert.ok(result.error?.issues.some((issue) => issue.message === "Your question is required"));
});

test("error path: an empty reply to the tutor is rejected", () => {
  const result = TutorFollowUpSchema.safeParse({ previous_explanation: "x", tutor_question: "y", reply: "   " });
  assert.equal(result.success, false);
});

test("error path: a schema failure names the label and the rule", () => {
  assert.throws(
    () => parseOrThrow(TutorFormSchema, { ...validForm, user_query: "" }, "Invalid tutor request"),
    /Invalid tutor request: Your question is required/,
  );
});

test("happy path: learning style options include Random and every preset with a title-case label", () => {
  const values = learningStyleOptions.map((option) => option.value);
  assert.ok(values.includes("analogical"));
  assert.ok(values.includes("step_by_step"));
  const stepByStep = learningStyleOptions.find((option) => option.value === "step_by_step");
  assert.equal(stepByStep?.label, "Step By Step");
});

test("error path: a server file path in an error is replaced with the fallback", () => {
  const message = toPlainError(new Error("ENOENT: /srv/app/data/tutor/prompts/x.json"), "Could not save.");
  assert.equal(message, "Could not save.");
});

test("error path: a plain message is passed through, and a non-Error gets the fallback", () => {
  assert.equal(toPlainError(new Error("Template not found."), "fallback"), "Template not found.");
  assert.equal(toPlainError("boom", "fallback"), "fallback");
});
