/**
 * Real requests against the real page list. Run from webui/:
 * node -e "require('jiti')(process.cwd(),{alias:{'@':process.cwd()+'/src'}})('./src/features/assistant/lib/similarity.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pages } from "../../pages/data/pages";
import { buildCatalogue } from "./catalogue";
import { rankBySimilarity } from "./similarity";

const catalogue = buildCatalogue(false, pages);

/** A request, and pages of which at least one must be in the top five. */
const CASES: [string, ...string[]][] = [
  ["I can't sleep at night", "/body/sleep"],
  ["sleep better", "/body/sleep"],
  ["I want to save money", "/money", "/money/budget", "/money/calculators"],
  ["read a pdf", "/reader"],
  ["improve my english speaking", "/linguistic/roleplay", "/linguistic/patterns", "/linguistic/everyday", "/practice/speech-rehearsal"],
  ["I have a job interview on Friday", "/practice/interview"],
  ["make my resume", "/career/cv"],
  ["looking for a job", "/career"],
  ["I am very stressed", "/gym/feel/stress"],
  ["I keep procrastinating and get distracted", "/gym/think/focus-session"],
  ["difficult conversation with my boss", "/people/hard-talk"],
  ["nervous about giving a presentation", "/practice/speech-rehearsal"],
  ["translate a sentence", "/linguistic/translator"],
  ["what should I cook tonight", "/tools/recipe-finder", "/tools/recipe-finder/cookbook"],
  ["draw a diagram", "/tools/diagram"],
  ["remind me to call mum", "/tasks/reminders", "/tasks"],
  ["memorise a list for my exam", "/gym/memory/palace", "/learning/memory-helper"],
  ["is this message a scam", "/tools/spot-scam"],
  ["change my password", "/settings/account"],
  ["learn guitar chords", "/gym/studio/chord-player"],
];

test("each request finds a fitting page in the top five", () => {
  const missed = CASES.flatMap(([query, ...expected]) => {
    const found = rankBySimilarity(catalogue, query).map((page) => page.href);
    return found.some((href) => expected.includes(href)) ? [] : [`${query} -> ${found.join(" ") || "nothing"}`];
  });
  assert.deepEqual(missed, []);
});

test("every page has a description and admin pages stay hidden", () => {
  assert.deepEqual(catalogue.filter((page) => !page.description).map((page) => page.href), []);
  assert.ok(!catalogue.some((page) => page.href.startsWith("/admin")));
});

test("words that match nothing return nothing", () => {
  assert.deepEqual(rankBySimilarity(catalogue, "zzzz qqqq"), []);
});
