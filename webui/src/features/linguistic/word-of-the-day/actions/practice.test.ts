import assert from "node:assert/strict";
import path from "node:path";
import { after, beforeEach, test } from "node:test";

// Stub the model and the learner's language pair. The real practice action runs on top of them.
const root = process.cwd();
let modelResult: { ok: true; data: unknown } | { ok: false; error: string } = { ok: true, data: {} };
const modelCalls: { sections: { label: string; value: string }[]; temperature?: number }[] = [];

class AiNotConfiguredError extends Error {}
const stubs: Record<string, unknown> = {
  "src/features/ai/lib/llm.ts": {
    getLlmForCurrentUser: async () => ({ client: {}, modelName: "test-model" }),
    AiNotConfiguredError,
  },
  "src/features/ai/lib/structured.ts": {
    runStructured: async (input: { sections: { label: string; value: string }[]; temperature?: number }) => {
      modelCalls.push({ sections: input.sections, temperature: input.temperature });
      return modelResult;
    },
  },
  "src/features/linguistic/language-profiles/lib/profiles-store.ts": {
    getChosenLanguagePairForCurrentUser: async () => ({ nativeLanguage: "English", targetLanguage: "Japanese", level: "A2", goal: "" }),
  },
};
const stubPaths = Object.keys(stubs).map((rel) => path.join(root, rel));
stubPaths.forEach((file, i) => {
  require.cache[file] = { id: file, filename: file, loaded: true, exports: Object.values(stubs)[i] } as unknown as NodeJS.Module;
});
const { wotdPracticeAction } = require("./practice") as typeof import("./practice");

after(() => {
  for (const file of stubPaths) delete require.cache[file];
});

const feedback = { feedback: "Good use of the word.", corrected_sentence: "公園で木漏れ日を見た。", verdict: "correct" };

function sectionValue(label: string): string | undefined {
  return modelCalls.at(-1)?.sections.find((section) => section.label === label)?.value;
}

beforeEach(() => {
  modelResult = { ok: true, data: feedback };
  modelCalls.length = 0;
});

test("an empty or blank sentence is refused before the model is called", async () => {
  for (const sentence of ["", "   "]) {
    const result = await wotdPracticeAction({ word: "木漏れ日", sentence });
    assert.deepEqual(result, { ok: false, error: "Write a sentence first." });
  }
  assert.equal(modelCalls.length, 0);
});

test("a sentence over the limit is refused with the limit in the message", async () => {
  const result = await wotdPracticeAction({ word: "木漏れ日", sentence: "a".repeat(301) });
  assert.deepEqual(result, { ok: false, error: "Keep it to 300 characters or fewer." });
  assert.equal(modelCalls.length, 0);
});

test("the feedback comes back from the model and is checked at a low temperature", async () => {
  const result = await wotdPracticeAction({ word: "木漏れ日", sentence: "  公園で木漏れ日を見た。 " });
  assert.deepEqual(result, { ok: true, data: feedback });
  assert.equal(modelCalls.length, 1);
  assert.equal(modelCalls[0].temperature, 0.2);
  assert.equal(sectionValue("Word"), "木漏れ日");
  assert.equal(sectionValue("Learner's sentence"), "公園で木漏れ日を見た。");
  assert.equal(sectionValue("Native language"), "English");
});

test("a past word keeps its own language, and the current pair is the fallback", async () => {
  await wotdPracticeAction({ word: "Alpha", sentence: "Hello.", target_language: "  Korean  " });
  assert.equal(sectionValue("Target language"), "Korean");

  await wotdPracticeAction({ word: "Alpha", sentence: "Hello.", target_language: "   " });
  assert.equal(sectionValue("Target language"), "Japanese");

  await wotdPracticeAction({ word: "Alpha", sentence: "Hello." });
  assert.equal(sectionValue("Target language"), "Japanese");
});

test("a model failure is passed back as a message", async () => {
  modelResult = { ok: false, error: "The model returned an answer that did not match." };
  const result = await wotdPracticeAction({ word: "木漏れ日", sentence: "公園で。" });
  assert.deepEqual(result, { ok: false, error: "The model returned an answer that did not match." });
});
