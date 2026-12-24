/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/story-sayer/lib/ledger.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Chapter } from "../types";
import { cast, draftProblems, entityKey, newEntities, quoteInStory, sealFacts, sealLinks } from "./ledger";

const route = { name: "Route", kind: "concept", meaning: "maps a URL to a function", persona: "Rhea" };
const depends = { name: "Depends", kind: "function", meaning: "declares a dependency", persona: "Dex" };
const prior = [{ entities: [route] } as unknown as Chapter];

test("term matching ignores case, punctuation and plurals", () => {
  assert.equal(entityKey("Routes"), entityKey("route"));
  assert.equal(entityKey("Pydantic-model"), entityKey("pydantic models"));
  assert.notEqual(entityKey("C++"), entityKey("C#"));
});

test("a quote must really be in the story", () => {
  assert.ok(quoteInStory("Rhea opens the **door**.", "Then Rhea opens the door, smiling."));
  assert.ok(!quoteInStory("Rhea closes the door.", "Rhea opens the door."));
  assert.ok(!quoteInStory("", "anything"));
  assert.equal(sealFacts([{ fact: "f", story_quote: "not there at all" }], "story")[0].inStory, false);
});

test("an entity keeps its first persona", () => {
  assert.deepEqual(newEntities([{ ...route, persona: "Someone else" }, depends], prior), [depends]);
  assert.equal(cast([...prior, { entities: [{ ...route, persona: "X" }] } as unknown as Chapter])[0].persona, "Rhea");
});

test("a continuation must connect to earlier chapters", () => {
  const base = { facts: [], entities: [depends], narrative: "Rhea meets Dex." };
  const link = { from: "routes", relation: "uses", to: "Depends", why: "" };
  assert.deepEqual(draftProblems({ ...base, links: [link] }, prior), []);
  assert.equal(draftProblems({ ...base, links: [] }, prior).length, 1);
  assert.equal(draftProblems({ ...base, narrative: "Dex alone.", links: [link] }, prior).length, 1);
  assert.match(draftProblems({ ...base, links: [{ ...link, to: "Ghost" }] }, prior)[0], /Ghost/);
});

test("links use canonical names and unknown ones are dropped", () => {
  const links = [
    { from: "routes", relation: "uses", to: "depends", why: "" },
    { from: "Route", relation: "uses", to: "Ghost", why: "" },
  ];
  assert.deepEqual(sealLinks(links, [route, depends]), [{ from: "Route", relation: "uses", to: "Depends", why: "" }]);
});
