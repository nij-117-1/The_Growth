import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { WotdResponseSchema, type WotdResponse } from "../types";

// The owner must come from the signed-in identity only. Stub the guard, then run the real store.
let currentUser = "amy";
const guardPath = path.join(process.cwd(), "src/features/identity/lib/auth-guard.ts");
const guardStub = { validateIdentity: async () => ({ username: currentUser, email: "", groups: [], mustChangePassword: false }) };
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: guardStub } as unknown as NodeJS.Module;

const userDataDir = mkdtempSync(path.join(tmpdir(), "wotd-user-data-"));
process.env.USER_DATA_DIR = userDataDir;
const store = require("./daily-store") as typeof import("./daily-store");

after(() => {
  delete require.cache[guardPath];
});

const settings = {
  target_language: "Japanese",
  native_language: "English",
  proficiency: "poetic",
  theme: "Nature",
  custom_instructions: "",
};

function word(overrides: Record<string, unknown> = {}): WotdResponse {
  return WotdResponseSchema.parse({
    word: "木漏れ日",
    native_translation: "sunlight through leaves",
    primary_definition: "Sunlight that filters through leaves.",
    example_sentence: "木漏れ日が好きだ。",
    example_translation: "I like the sunlight through leaves.",
    target_language: "Japanese",
    native_language: "English",
    ...overrides,
  });
}

test("the same settings give the same key, and any change gives a new one", () => {
  const base = store.settingsKey(settings);
  assert.equal(store.settingsKey({ ...settings }), base);
  const changes: Partial<typeof settings>[] = [
    { target_language: "Korean" },
    { native_language: "French" },
    { proficiency: "slang" },
    { theme: "Food" },
    { custom_instructions: "only untranslatable words" },
  ];
  for (const change of changes) {
    assert.notEqual(store.settingsKey({ ...settings, ...change }), base, JSON.stringify(change));
  }
});

test("a saved word is found again the same day for the same settings", async () => {
  currentUser = "amy";
  const key = store.settingsKey(settings);
  assert.equal(await store.findTodaysWord("2026-05-01", key), null, "nothing saved yet");

  const saved = await store.saveTodaysWord("2026-05-01", key, word());
  assert.equal(saved.word, "木漏れ日");
  assert.equal((await store.findTodaysWord("2026-05-01", key))?.word, "木漏れ日");
  assert.equal(await store.findTodaysWord("2026-05-02", key), null, "a new day has no word yet");
  assert.equal(await store.findTodaysWord("2026-05-01", store.settingsKey({ ...settings, theme: "Food" })), null);
});

test("a second save on the same day keeps the first word", async () => {
  currentUser = "amy";
  const key = store.settingsKey({ ...settings, theme: "Art" });
  await store.saveTodaysWord("2026-05-03", key, word({ word: "first" }));
  const second = await store.saveTodaysWord("2026-05-03", key, word({ word: "second" }));
  assert.equal(second.word, "first");
  assert.equal((await store.findTodaysWord("2026-05-03", key))?.word, "first");
});

test("past words are newest day first, each word once, and damaged entries are skipped", async () => {
  currentUser = "past-user";
  await store.saveTodaysWord("2026-06-01", "k1", word({ word: "Alpha" }));
  await store.saveTodaysWord("2026-06-02", "k1", word({ word: "beta" }));
  await store.saveTodaysWord("2026-06-02", "k2", word({ word: "Alpha" }));
  await store.saveTodaysWord("2026-06-02", "k3", word({ word: "Alpha", target_language: "Korean" }));
  const file = path.join(userDataDir, "past-user", "word-of-the-day.json");
  const raw = JSON.parse(readFileSync(file, "utf8"));
  raw.days["2026-06-02"]["broken"] = { word: 7 };
  writeFileSync(file, JSON.stringify(raw));

  // The newest day comes first, and within a day the latest save comes first.
  // A word repeats only in another language. The older Japanese "Alpha" is dropped because
  // the newer one already listed it.
  const past = await store.getPastWordsForCurrentUser();
  assert.deepEqual(
    past.map((item) => [item.date, item.target_language, item.word]),
    [
      ["2026-06-02", "Korean", "Alpha"],
      ["2026-06-02", "Japanese", "Alpha"],
      ["2026-06-02", "Japanese", "beta"],
    ],
  );
});

test("a word from an older save with no date takes the date of its day", async () => {
  currentUser = "legacy";
  const dir = path.join(userDataDir, "legacy");
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    path.join(dir, "word-of-the-day.json"),
    JSON.stringify({ days: { "2026-04-10": { k: { word: "Gamma", target_language: "Japanese" } } } }),
  );
  const past = await store.getPastWordsForCurrentUser();
  assert.equal(past.length, 1);
  assert.equal(past[0].date, "2026-04-10");
});

test("a user with no saved words gets an empty list and no word", async () => {
  currentUser = "nobody";
  assert.deepEqual(await store.getPastWordsForCurrentUser(), []);
  assert.equal(await store.findTodaysWord("2026-05-01", store.settingsKey(settings)), null);
});

test("another user cannot see or reuse someone else's words", async () => {
  currentUser = "amy";
  const key = store.settingsKey({ ...settings, theme: "Travel" });
  await store.saveTodaysWord("2026-07-01", key, word({ word: "Amy only" }));

  currentUser = "ben";
  assert.equal(await store.findTodaysWord("2026-07-01", key), null);
  const kept = await store.saveTodaysWord("2026-07-01", key, word({ word: "Ben's own" }));
  assert.equal(kept.word, "Ben's own");
  assert.ok(!(await store.getPastWordsForCurrentUser()).some((item) => item.word === "Amy only"));

  currentUser = "amy";
  assert.equal((await store.findTodaysWord("2026-07-01", key))?.word, "Amy only");
  assert.ok(!(await store.getPastWordsForCurrentUser()).some((item) => item.word === "Ben's own"));
});

test("only the most recent 90 days are kept", async () => {
  currentUser = "long-run";
  const start = Date.UTC(2026, 0, 1);
  for (let i = 0; i < 91; i++) {
    const day = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
    await store.saveTodaysWord(day, "k", word({ word: `w${i}` }));
  }
  const past = await store.getPastWordsForCurrentUser();
  assert.equal(past.length, 90);
  assert.equal(past[0].word, "w90");
  assert.equal(past.at(-1)?.word, "w1");
  assert.equal(await store.findTodaysWord("2026-01-01", "k"), null, "the oldest day was dropped");
});

test("a damaged store is never overwritten by a save", async () => {
  currentUser = "broken";
  const dir = path.join(userDataDir, "broken");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "word-of-the-day.json");
  writeFileSync(file, "{not json");

  await assert.rejects(store.saveTodaysWord("2026-08-01", "k", word()));
  await assert.rejects(store.findTodaysWord("2026-08-01", "k"));
  assert.equal(readFileSync(file, "utf8"), "{not json");
});
