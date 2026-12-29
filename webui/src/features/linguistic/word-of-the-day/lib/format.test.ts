import assert from "node:assert/strict";
import { test } from "node:test";
import { WotdResponseSchema, type WotdResponse } from "../types";
import { exampleOf, localDateString, wotdDetails, wotdToMarkdown } from "./format";

function word(overrides: Record<string, unknown> = {}): WotdResponse {
  return WotdResponseSchema.parse({
    word: "木漏れ日",
    reading: "komorebi",
    native_translation: "sunlight through leaves",
    phonetic_and_audio_guide: "ko-mo-re-bi",
    primary_definition: "Sunlight that filters through the leaves of trees.",
    example_sentence: "公園で木漏れ日を浴びた。",
    example_translation: "I stood in the sunlight through the leaves in the park.",
    the_vibe_check: "Used in calm, poetic descriptions of nature.",
    morphology_breakdown: "木 (tree) + 漏れ (leak) + 日 (sun).",
    historical_evolution: "Meaning has stayed close to the original image.",
    synonym_web: ["木陰 - shade of a tree", "陽だまり - warm sunny spot"],
    date: "2026-03-04",
    target_language: "Japanese",
    native_language: "English",
    ...overrides,
  });
}

test("localDateString gives the local calendar day with zero padding", () => {
  const cases: [Date, string][] = [
    [new Date(2026, 0, 5, 0, 0), "2026-01-05"],
    [new Date(2026, 11, 31, 23, 59), "2026-12-31"],
    [new Date(2024, 1, 29, 12, 0), "2024-02-29"],
  ];
  for (const [now, expected] of cases) {
    assert.equal(localDateString(now), expected);
  }
});

test("exampleOf prefers the split example and trims it", () => {
  assert.deepEqual(exampleOf(word({ example_sentence: "  Hola.  ", example_translation: " Hello. " })), {
    sentence: "Hola.",
    translation: "Hello.",
  });
});

test("exampleOf falls back to the combined sentence saved before the split", () => {
  const old = word({ example_sentence: "   ", example_translation: undefined, modern_usage_sentence: " Old sentence. " });
  assert.deepEqual(exampleOf(old), { sentence: "Old sentence.", translation: "" });
});

test("exampleOf gives an empty pair when nothing was saved", () => {
  assert.deepEqual(exampleOf(word({ example_sentence: "", modern_usage_sentence: "" })), { sentence: "", translation: "" });
});

test("wotdDetails lists the four deeper parts in order and leaves out empty ones", () => {
  const titles = wotdDetails(word()).map((part) => part.title);
  assert.deepEqual(titles, ["When to use it", "How the word is built", "A short history", "Related words"]);

  const related = wotdDetails(word()).find((part) => part.title === "Related words");
  assert.equal(related?.body, "- 木陰 - shade of a tree\n- 陽だまり - warm sunny spot");

  const sparse = wotdDetails(
    word({ the_vibe_check: "  ", morphology_breakdown: "", historical_evolution: "Stable.", synonym_web: [] }),
  );
  assert.deepEqual(sparse.map((part) => part.title), ["A short history"]);
});

test("wotdToMarkdown writes the heading, meta line and sections in order", () => {
  const markdown = wotdToMarkdown(word());
  assert.ok(markdown.startsWith("# 木漏れ日\n\nkomorebi · sunlight through leaves\n\n_Japanese · 2026-03-04 · AI-generated_"));
  const order = ["## Meaning", "## Pronunciation", "## Example", "## When to use it", "## How the word is built", "## A short history", "## Related words"];
  let last = -1;
  for (const heading of order) {
    const at = markdown.indexOf(heading);
    assert.ok(at > last, `${heading} should come after the previous section`);
    last = at;
  }
  assert.ok(markdown.includes("公園で木漏れ日を浴びた。\n\nI stood in the sunlight"));
  assert.ok(markdown.endsWith("\n"));
});

test("wotdToMarkdown leaves out the meta line and empty sections when they are missing", () => {
  const markdown = wotdToMarkdown(
    word({ reading: "", date: undefined, target_language: undefined, phonetic_and_audio_guide: "", example_sentence: "", example_translation: "", modern_usage_sentence: "", the_vibe_check: "", morphology_breakdown: "", historical_evolution: "", synonym_web: [] }),
  );
  assert.equal(markdown, "# 木漏れ日\n\nsunlight through leaves\n\n## Meaning\n\nSunlight that filters through the leaves of trees.\n");
});
