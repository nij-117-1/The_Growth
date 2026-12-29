/**
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/learning/story-sayer/lib/export.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Chapter, StoryThread } from "../types";
import { threadMarkdown } from "./ledger";

function chapter(over: Partial<Chapter>): Chapter {
  return {
    id: "c1",
    parentId: null,
    topic: "Routing",
    notes: "",
    title: "The Gate",
    bridge: "Routing decides which handler runs.",
    narrative: "Rhea opens the gate.",
    facts: [{ fact: "A route maps a path to a function.", quote: "Rhea opens the gate.", inStory: true }],
    entities: [{ name: "Route", kind: "concept", meaning: "maps a URL to a function", persona: "Rhea" }],
    links: [{ from: "Route", relation: "calls", to: "Handler", why: "the match runs it" }],
    questions: [{ question: "What does a route map?", answer: "A path to a function." }],
    nextTopics: [],
    createdAt: "2026-12-01T00:00:00.000Z",
    ...over,
  };
}

function thread(chapters: Chapter[]): StoryThread {
  return {
    id: "t1",
    masterSubjectId: "subject-python",
    title: "The Gate Keeper",
    style: "Adventure quest",
    chapters,
    sched: { intervalDays: 1, ease: 2.5, repetitions: 0, lapses: 0 },
    dueAt: "2026-12-02T00:00:00.000Z",
    lastReviewedAt: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };
}

test("happy path: the export has the title, the review warning, the cast and numbered chapters", () => {
  const md = threadMarkdown(thread([chapter({})]));
  assert.ok(md.startsWith("# The Gate Keeper\n"));
  assert.match(md, /AI-generated\. Check facts against a trusted source\./);
  assert.match(md, /- \*\*Rhea\*\* = Route: maps a URL to a function/);
  assert.match(md, /## 1\. The Gate \(Routing\)/);
  assert.match(md, /- A route maps a path to a function\./);
  assert.match(md, /- Route → calls → Handler: the match runs it/);
});

test("empty state: a story with no chapters still exports its title and warning", () => {
  const md = threadMarkdown(thread([]));
  assert.ok(md.startsWith("# The Gate Keeper"));
  assert.doesNotMatch(md, /## \d+\./);
});

test("boundary: chapters are numbered in order and the cast lists each term once", () => {
  const second = chapter({
    id: "c2",
    title: "The Hall",
    topic: "Dependencies",
    entities: [
      { name: "routes", kind: "concept", meaning: "a duplicate spelling", persona: "Other" },
      { name: "Depends", kind: "function", meaning: "declares a dependency", persona: "Dex" },
    ],
  });
  const md = threadMarkdown(thread([chapter({}), second]));
  assert.ok(md.indexOf("## 1. The Gate") < md.indexOf("## 2. The Hall"));
  assert.equal((md.match(/\*\*Rhea\*\*/g) ?? []).length, 1);
  assert.doesNotMatch(md, /\*\*Other\*\*/);
  assert.match(md, /- \*\*Dex\*\* = Depends/);
});
