// src/features/learning/tutor/actions/explain.test.ts
import assert from "node:assert/strict";
import path from "node:path";
import { after, beforeEach, test } from "node:test";
import { learningStyles } from "../types";

// Stub the signed-in guard, the model resolver and the structured-output call. No model is called.
type Captured = { instructions: string; sections: { label: string; value: string }[] };
let captured: Captured | null = null;
let structuredResult: unknown = null;
let llmError: Error | null = null;

const srcRoot = path.join(process.cwd(), "src");
const stubs: [string, Record<string, unknown>][] = [
  [
    path.join(srcRoot, "features/identity/lib/auth-guard.ts"),
    { validateIdentity: async () => ({ username: "omar", email: "", groups: [], mustChangePassword: false }) },
  ],
  [
    path.join(srcRoot, "features/ai/lib/llm.ts"),
    {
      getLlmForCurrentUser: async () => {
        if (llmError) throw llmError;
        return { client: {}, modelName: "test-model" };
      },
    },
  ],
  [
    path.join(srcRoot, "features/learning/lib/structured.ts"),
    {
      runStructured: async (input: Captured) => {
        captured = { instructions: input.instructions, sections: input.sections };
        return structuredResult;
      },
    },
  ],
];
for (const [file, exports] of stubs) {
  require.cache[file] = { id: file, filename: file, loaded: true, exports } as unknown as NodeJS.Module;
}

const explain = require("./explain") as typeof import("./explain");

after(() => {
  for (const [file] of stubs) delete require.cache[file];
});

const form = {
  system_prompt: "You are a patient tutor who explains clearly.",
  user_query: "Why does ice float on water?",
  student_level: "Beginner",
  learning_style: "analogical",
  current_scenario: "a science homework question",
  last_topic_taught: "",
};

const okResponse = {
  ok: true,
  data: { adapted_explanation: "Ice is less dense.", concept_analogy: null, tutor_feedback: "Good question. What is density?" },
};

const followUp = {
  previous_explanation: "Ice has more space between molecules.",
  tutor_question: "What happens to density when a solid forms?",
  reply: "It gets smaller",
};

beforeEach(() => {
  captured = null;
  structuredResult = okResponse;
  llmError = null;
});

const sectionValue = (label: string) => captured?.sections.find((section) => section.label === label)?.value;

test("happy path: a valid form returns the explanation, with a missing analogy as an empty string", async () => {
  const result = await explain.tutorExplainAction(form);
  assert.deepEqual(result, {
    ok: true,
    data: { adapted_explanation: "Ice is less dense.", concept_analogy: "", tutor_feedback: "Good question. What is density?" },
  });
});

test("happy path: the question, level and scenario are sent, with the chosen persona in the instructions", async () => {
  await explain.tutorExplainAction(form);
  assert.ok(captured);
  assert.equal(sectionValue("Student question"), "Why does ice float on water?");
  assert.equal(sectionValue("Student level"), "Beginner");
  assert.equal(sectionValue("Current scenario"), "a science homework question");
  assert.equal(sectionValue("Previous explanation"), undefined);
  assert.match(captured.instructions, /Teaching persona chosen by the student:\nYou are a patient tutor/);
});

test("boundary: a Random learning style is replaced with one real style before it is sent", async () => {
  await explain.tutorExplainAction({ ...form, learning_style: "random" });
  const sent = sectionValue("Learning style");
  assert.ok(sent, "learning style was sent");
  assert.ok((learningStyles as readonly string[]).includes(sent), `"${sent}" is a real style`);
});

test("happy path: a follow-up sends the previous lesson and the student's reply", async () => {
  await explain.tutorExplainAction(form, followUp);
  assert.equal(sectionValue("Previous explanation"), followUp.previous_explanation);
  assert.equal(sectionValue("Your previous question"), followUp.tutor_question);
  assert.equal(sectionValue("Student reply"), "It gets smaller");
});

test("error path: an invalid form is refused with a readable message and no model call", async () => {
  const result = await explain.tutorExplainAction({ ...form, user_query: "" });
  assert.deepEqual(result, { ok: false, error: "Invalid tutor request: Your question is required" });
  assert.equal(captured, null);
});

test("error path: an empty follow-up reply is refused and no model call is made", async () => {
  const result = await explain.tutorExplainAction(form, { ...followUp, reply: "   " });
  assert.deepEqual(result, { ok: false, error: "Invalid reply: Write your answer first" });
  assert.equal(captured, null);
});

test("error path: a failure from the model call is returned as its plain message", async () => {
  structuredResult = { ok: false, error: "The model is busy. Try again." };
  const result = await explain.tutorExplainAction(form);
  assert.deepEqual(result, { ok: false, error: "The model is busy. Try again." });
});

test("error path: a configuration error with a plain message is passed through", async () => {
  llmError = new Error("No AI profile is set up for this account.");
  const result = await explain.tutorExplainAction(form);
  assert.deepEqual(result, { ok: false, error: "No AI profile is set up for this account." });
});

test("error path: an error that carries a server path is replaced with the generic message", async () => {
  llmError = new Error("ENOENT: /srv/app/data/ai/profiles.json");
  const result = await explain.tutorExplainAction(form);
  assert.deepEqual(result, { ok: false, error: "The lesson could not be generated. Please try again." });
});
