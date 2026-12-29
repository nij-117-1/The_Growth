import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, beforeEach, test } from "node:test";
import { localDateString } from "../lib/format";

// Stub the identity, the learner's language pair, and the model call. The real action and store then run.
const root = process.cwd();
let currentUser = "amy";
let pairSaved = true;
let modelResult: { ok: true; data: Record<string, unknown> } | { ok: false; error: string } = { ok: true, data: {} };
const modelCalls: { sections: { label: string; value: string }[] }[] = [];
let wordCounter = 0;

class AiNotConfiguredError extends Error {}
const { ProfileError } = require(path.join(root, "src/features/linguistic/language-profiles/lib/profiles.ts")) as typeof import("../../language-profiles/lib/profiles");

const stubs: Record<string, unknown> = {
  "src/features/ai/lib/llm.ts": {
    getCurrentIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }),
    getLlmForCurrentUser: async () => ({ client: {}, modelName: "test-model" }),
    AiNotConfiguredError,
  },
  "src/features/ai/lib/structured.ts": {
    runStructured: async (input: { sections: { label: string; value: string }[] }) => {
      modelCalls.push({ sections: input.sections });
      if (!modelResult.ok) return modelResult;
      wordCounter += 1;
      return { ok: true, data: { ...modelResult.data, word: `word${wordCounter}`, example_sentence: "Example." } };
    },
  },
  "src/features/linguistic/language-profiles/lib/profiles-store.ts": {
    getChosenLanguagePairForCurrentUser: async () => {
      if (!pairSaved) throw new ProfileError("Choose a language pair on the Linguistic page before using this tool.");
      return { nativeLanguage: "English", targetLanguage: "Japanese", level: "A2", goal: "Read novels" };
    },
  },
};
const stubPaths = Object.keys(stubs).map((rel) => path.join(root, rel));
stubPaths.forEach((file, i) => {
  require.cache[file] = { id: file, filename: file, loaded: true, exports: Object.values(stubs)[i] } as unknown as NodeJS.Module;
});

process.env.USER_DATA_DIR = mkdtempSync(path.join(tmpdir(), "wotd-action-data-"));
const actions = require("./generate") as typeof import("./generate");
const daily = require("../lib/daily-store") as typeof import("../lib/daily-store");

after(() => {
  for (const file of stubPaths) delete require.cache[file];
});

const form = { target_language: "Korean", native_language: "French", proficiency: "random", theme: "Nature", custom_instructions: "" };
const TODAY = localDateString(new Date());

function modelWord(extra: Record<string, unknown> = {}) {
  return {
    native_translation: "sunlight through leaves",
    reading: "",
    phonetic_and_audio_guide: "ko-mo-re-bi",
    primary_definition: "Light through leaves.",
    example_translation: "A translation.",
    the_vibe_check: "Calm.",
    morphology_breakdown: "",
    historical_evolution: "",
    synonym_web: [],
    ...extra,
  };
}

function sectionValue(call: { sections: { label: string; value: string }[] }, label: string): string | undefined {
  return call.sections.find((section) => section.label === label)?.value;
}

beforeEach(() => {
  currentUser = "amy";
  pairSaved = true;
  modelResult = { ok: true, data: modelWord() };
  modelCalls.length = 0;
});

test("the form is checked before anything else runs", async () => {
  const cases: [Record<string, unknown>, string][] = [
    [{ ...form, target_language: "" }, "Target language is required"],
    [{ ...form, theme: "" }, "Theme is required"],
    [{ ...form, today: "2026/03/04" }, "Date must be YYYY-MM-DD"],
  ];
  for (const [input, message] of cases) {
    const result = await actions.wotdGenerateAction(input as never);
    assert.deepEqual(result, { ok: false, error: message });
  }
  assert.equal(modelCalls.length, 0);
});

test("without a chosen language pair the learner gets the real reason, and no model call", async () => {
  pairSaved = false;
  const result = await actions.wotdGenerateAction(form as never);
  assert.deepEqual(result, { ok: false, error: "Choose a language pair on the Linguistic page before using this tool." });
  assert.equal(modelCalls.length, 0);
});

test("the languages come from the saved pair, not from the browser, and a new word is saved", async () => {
  const result = await actions.wotdGenerateAction({ ...form, target_language: "Klingon" } as never);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.target_language, "Japanese");
  assert.equal(result.data.native_language, "English");
  assert.equal(result.data.date, TODAY);
  assert.equal(modelCalls.length, 1);
  assert.equal(sectionValue(modelCalls[0], "Target language"), "Japanese");
  assert.equal(sectionValue(modelCalls[0], "Learner's CEFR level"), "A2");
  assert.equal(sectionValue(modelCalls[0], "Word style"), "Random: choose a style that suits the theme.");
  assert.equal(sectionValue(modelCalls[0], "Thematic focus"), "Nature");
});

test("the same settings on the same day return the same word without a second model call", async () => {
  const first = await actions.wotdGenerateAction({ ...form, theme: "Travel" } as never);
  const second = await actions.wotdGenerateAction({ ...form, theme: "Travel" } as never);
  assert.equal(first.ok && second.ok, true);
  if (!first.ok || !second.ok) return;
  assert.equal(second.data.word, first.data.word);
  assert.equal(modelCalls.length, 1);

  const changed = await actions.wotdGenerateAction({ ...form, theme: "Food" } as never);
  assert.equal(changed.ok, true);
  assert.equal(modelCalls.length, 2, "changed settings ask the model again");
});

test("a far-off date from the browser is replaced by the server's day", async () => {
  const result = await actions.wotdGenerateAction({ ...form, theme: "Emotions", today: "1999-01-01" } as never);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.date, TODAY);
  assert.equal(sectionValue(modelCalls[0], "Date"), TODAY);
});

test("words from earlier days are passed to the model so it does not repeat them", async () => {
  await daily.saveTodaysWord("2000-01-01", "old-key", {
    ...modelWord({ word: "Earlier" }),
    date: "2000-01-01",
    target_language: "Japanese",
    native_language: "English",
  } as never);
  await actions.wotdGenerateAction({ ...form, theme: "Everyday life", target_language: "Japanese" } as never);
  assert.equal(modelCalls.length, 1);
  assert.ok(sectionValue(modelCalls[0], "Words already given")?.split(", ").includes("Earlier"));
});

test("a model failure is returned as a message and nothing is saved", async () => {
  modelResult = { ok: false, error: "The model did not answer in time." };
  const result = await actions.wotdGenerateAction({ ...form, theme: "Science" } as never);
  assert.deepEqual(result, { ok: false, error: "The model did not answer in time." });
  assert.equal(await daily.findTodaysWord(TODAY, daily.settingsKey({ target_language: "Japanese", native_language: "English", proficiency: "random", theme: "Science", custom_instructions: "" }) + "A2"), null);
});

test("another user never receives the first user's word for the same settings", async () => {
  currentUser = "amy";
  const amys = await actions.wotdGenerateAction({ ...form, theme: "Art" } as never);
  currentUser = "ben";
  const bens = await actions.wotdGenerateAction({ ...form, theme: "Art" } as never);
  assert.equal(amys.ok && bens.ok, true);
  if (!amys.ok || !bens.ok) return;
  assert.notEqual(bens.data.word, amys.data.word);
  assert.equal(modelCalls.length, 2, "ben's first request calls the model");
});
