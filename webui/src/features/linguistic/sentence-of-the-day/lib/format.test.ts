import { test } from "node:test";
import assert from "node:assert/strict";
import { localDateString, resolveToday, sentenceToMarkdown } from "./format";
import type { SentenceResponse } from "../types";

const base: SentenceResponse = {
  date: "2026-12-29",
  target_language: "Spanish",
  context_setting: "casual",
  complexity_level: "intermediate",
  target_sentence: "Me estás tomando el pelo.",
  pronunciation: "",
  literal_translation: "you are taking my hair",
  natural_translation: "You're pulling my leg.",
  grammatical_highlight: "Present progressive with estar.",
  cultural_context: "Used playfully with friends.",
  substitution_options: [{ sentence: "Me estás tomando el día.", meaning: "You're taking my day." }],
  practised_on: "",
};

test("localDateString: pads month and day to two digits", () => {
  assert.equal(localDateString(new Date(2026, 0, 5, 9, 30)), "2026-01-05");
  assert.equal(localDateString(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
});

test("resolveToday: uses the browser date when it is close to the server date", () => {
  const now = new Date(2026, 11, 29, 12);
  assert.equal(resolveToday("2026-12-29", now), "2026-12-29");
  assert.equal(resolveToday("2026-12-30", now), "2026-12-30", "a day ahead, another time zone");
  assert.equal(resolveToday("2026-12-27", now), "2026-12-27", "two days behind is still plausible");
});

test("resolveToday: falls back to the server date when the browser date is far off or missing", () => {
  const now = new Date(2026, 11, 29, 12);
  assert.equal(resolveToday("2026-12-20", now), "2026-12-29", "nine days behind");
  assert.equal(resolveToday("2030-01-01", now), "2026-12-29", "years ahead");
  assert.equal(resolveToday(undefined, now), "2026-12-29", "no browser date");
  assert.equal(resolveToday("", now), "2026-12-29", "empty browser date");
});

test("sentenceToMarkdown: writes every part as a labelled lesson with a footer", () => {
  const md = sentenceToMarkdown(base);
  assert.match(md, /^# Me estás tomando el pelo\.\n/);
  assert.match(md, /Meaning: You're pulling my leg\./);
  assert.match(md, /Word for word: you are taking my hair/);
  assert.match(md, /## Grammar\n\nPresent progressive with estar\./);
  assert.match(md, /## Culture and use\n\nUsed playfully with friends\./);
  assert.match(md, /## Variations\n\n- Me estás tomando el día\. \(You're taking my day\.\)/);
  assert.match(md, /_Spanish · 2026-12-29 · AI-generated_\n$/);
});

test("sentenceToMarkdown: empty fields are left out, not printed as blank labels", () => {
  const md = sentenceToMarkdown({
    ...base,
    pronunciation: "   ",
    natural_translation: "",
    cultural_context: "",
    substitution_options: [],
  });
  assert.doesNotMatch(md, /Pronunciation:/);
  assert.doesNotMatch(md, /Meaning:/);
  assert.doesNotMatch(md, /Culture and use/);
  assert.doesNotMatch(md, /Variations/);
});

test("sentenceToMarkdown: a variation without a meaning is listed on its own", () => {
  const md = sentenceToMarkdown({
    ...base,
    substitution_options: [{ sentence: "Me estás tomando el pelo ya.", meaning: "  " }],
  });
  assert.match(md, /- Me estás tomando el pelo ya\.\n/);
  assert.doesNotMatch(md, /\(\s*\)/);
});

test("sentenceToMarkdown: a footer without a date or language keeps only what it has", () => {
  const md = sentenceToMarkdown({ ...base, date: "", target_language: "" });
  assert.match(md, /_AI-generated_\n$/);
});
