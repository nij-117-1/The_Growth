import { test } from "node:test";
import assert from "node:assert/strict";
import { assessmentMarkdown, challengeMarkdown, fibMarkdown } from "./export";
import { directionLabel } from "./options";
import type { AssessmentResult, ChallengeResult, FibResult } from "../types";

const question = {
  id: "q1",
  text: "How do you say hello?",
  options: { A: "Hola", B: "Adiós", C: "Gracias", D: "Por favor" },
  correct: "A",
  explanation: "Hola is the greeting.",
};

test("assessment sheet lists the questions with options and a separate answer key", () => {
  const result = { assessment_title: "Greetings", questions: [question] } as AssessmentResult;
  const md = assessmentMarkdown(result);
  assert.ok(md.startsWith("# Greetings\n"));
  assert.ok(md.includes("### 1. How do you say hello?\n\n- A. Hola\n- B. Adiós"));
  assert.ok(md.endsWith("## Answer key\n\n1. **A**. Hola is the greeting.\n"));
});

test("assessment sheet falls back to a default title when it is empty", () => {
  const result = { assessment_title: "", questions: [question] } as AssessmentResult;
  assert.ok(assessmentMarkdown(result).startsWith("# Multiple-choice test\n"));
});

test("fill in the blank sheet shows context clues and the answer key", () => {
  const result = {
    questions: [
      { sentence: "I ____ tea.", correct_word: "drink", hint: "", context_clue: "I drink tea." },
      { sentence: "She ____ .", correct_word: "runs", hint: "", context_clue: "" },
    ],
  } as FibResult;
  const md = fibMarkdown(result);
  assert.ok(md.includes("1. I ____ tea. (I drink tea.)\n2. She ____ ."));
  assert.ok(md.includes("1. **drink**\n2. **runs**"));
});

test("challenge sheet keeps the attempt and skips empty sections", () => {
  const base = {
    test_type: "translate_to_target",
    challenge_instruction: "Translate this.",
    source_text: "Where is the station?",
    correct_reference: "Où est la gare ?",
    vocabulary_highlights: [],
    cultural_tip: null,
    pair: { native: "English", target: "French" },
  } as unknown as ChallengeResult;

  const bare = challengeMarkdown(base);
  assert.ok(!bare.includes("My attempt"));
  assert.ok(!bare.includes("Vocabulary"));
  assert.ok(!bare.includes("Cultural tip"));
  assert.ok(bare.includes("**Translate into French**"));
  assert.ok(bare.includes("> Where is the station?"));

  const withAttempt = challengeMarkdown({
    ...base,
    vocabulary_highlights: ["station"],
    cultural_tip: "Use 'gare' for trains.",
    progress: { attempt: "  Où est la gare  ", revealed: false, feedback: { feedback: "Good.", corrected_version: null, improvement_tip: null, verdict: "correct" } },
  } as ChallengeResult);
  assert.ok(withAttempt.includes("## My attempt\n\nOù est la gare"));
  assert.ok(withAttempt.includes("## Feedback\n\nGood."));
  assert.ok(withAttempt.includes("- station"));
  assert.ok(withAttempt.includes("## Cultural tip\n\nUse 'gare' for trains."));
});

test("direction labels use the saved language pair and fall back when it is missing", () => {
  const pair = { native: "English", target: "Spanish" };
  assert.equal(directionLabel("translate_to_target", pair), "Translate into Spanish");
  assert.equal(directionLabel("translate_to_native", pair), "Translate into English");
  assert.equal(directionLabel("explain_meaning"), "Explain the meaning and nuance");
  assert.equal(directionLabel("translate_to_target"), "Translate into the target language");
  assert.equal(directionLabel("unknown_mode", pair), "unknown_mode");
});
