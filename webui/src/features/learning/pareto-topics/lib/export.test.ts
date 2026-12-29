// src/features/learning/pareto-topics/lib/export.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { PARETO_DEFAULTS, formSummary } from "../options";
import type { ParetoList, ParetoTopic } from "../types";
import { toParetoInput } from "./input";
import { keptTopicsFileName, keptTopicsMarkdown } from "./export";
import { FIELD_MAX, GOAL_MAX, INSTRUCTIONS_MAX, LEVEL_MAX } from "./validate";

function topic(title: string, kept: boolean, workShare: number | null = null): ParetoTopic {
  return { kept, title, why: "", keyIdeas: [], workShare };
}

function listWith(topics: ParetoTopic[], field = "Data analysis"): ParetoList {
  return {
    id: "list-1",
    form: { ...PARETO_DEFAULTS, field, goal: "Do the core work", level: "advanced" },
    result: { topics, skipForNow: [], coachNote: "" },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

const form = { field: "Data analysis", goal: "Get a first job", level: "intermediate", instructions: "" };

test("happy path: input is trimmed and an empty instruction becomes 'None'", () => {
  assert.deepEqual(toParetoInput({ ...form, field: "  Data analysis  ", instructions: "   " }), {
    field: "Data analysis",
    goal: "Get a first job",
    level: "intermediate",
    customInstructions: "None",
  });
});

test("a filled instruction is kept as typed (trimmed)", () => {
  assert.equal(toParetoInput({ ...form, instructions: "  Free tools only  " }).customInstructions, "Free tools only");
});

test("error path: each required field refuses blank input with its label", () => {
  const cases: Array<[Partial<typeof form>, RegExp]> = [
    [{ field: " " }, /Field is required\./],
    [{ goal: "" }, /Goal is required\./],
    [{ level: "\t" }, /Level is required\./],
  ];
  for (const [override, message] of cases) {
    assert.throws(() => toParetoInput({ ...form, ...override }), message);
  }
});

test("boundary: values exactly at the limit pass; one over the limit is refused", () => {
  const limits: Array<[keyof typeof form, number, string]> = [
    ["field", FIELD_MAX, "Field"],
    ["goal", GOAL_MAX, "Goal"],
    ["level", LEVEL_MAX, "Level"],
  ];
  for (const [key, max, label] of limits) {
    assert.doesNotThrow(() => toParetoInput({ ...form, [key]: "x".repeat(max) }));
    assert.throws(() => toParetoInput({ ...form, [key]: "x".repeat(max + 1) }), new RegExp(`${label} must be ${max} characters or fewer\\.`));
  }
  assert.doesNotThrow(() => toParetoInput({ ...form, instructions: "x".repeat(INSTRUCTIONS_MAX) }));
  assert.throws(() => toParetoInput({ ...form, instructions: "x".repeat(INSTRUCTIONS_MAX + 1) }), /Instructions must be 1000 characters or fewer\./);
});

test("export: only kept topics appear, in their saved order, with the form summary", () => {
  const md = keptTopicsMarkdown(
    listWith([
      { kept: true, title: "SQL", why: "Used daily.", keyIdeas: ["joins", "filters"], workShare: 40 },
      topic("Charts", false, 20),
      { kept: true, title: "  ", why: "", keyIdeas: [], workShare: null },
    ]),
  );
  assert.ok(md.startsWith("# Data analysis\n\nDo the core work · Advanced\n\n## SQL"));
  assert.ok(md.includes("About 40% of day-to-day work (rough estimate)."));
  assert.ok(md.includes("- joins\n- filters"));
  assert.ok(!md.includes("Charts"));
  assert.ok(md.includes("## Topic\n"), "a blank title falls back to 'Topic'");
  assert.ok(md.endsWith("Topics from 80/20 Topics. The work shares are rough estimates.\n"));
});

test("empty state: with nothing kept the export has only the heading and footer", () => {
  const md = keptTopicsMarkdown(listWith([topic("SQL", false)]));
  assert.equal(md.includes("## "), false);
  assert.ok(md.includes("# Data analysis"));
});

test("file name: slugged from the field, with a fallback for blank or symbol-only fields", () => {
  const name = (field: string) => keptTopicsFileName(listWith([], field));
  assert.equal(name("Data analysis"), "data-analysis-kept-topics.md");
  assert.equal(name("  C++ / Rust!  "), "c-rust-kept-topics.md");
  assert.equal(name("!!!"), "topics-kept-topics.md");
  assert.equal(name("a".repeat(100)).length, 60 + "-kept-topics.md".length);
});

test("summary label: a preset level is capitalised; a custom level is shown as typed", () => {
  assert.equal(formSummary({ goal: "Talk about it well", level: "beginner" }), "Talk about it well · Beginner");
  assert.equal(formSummary({ goal: "Get a first job", level: "Own words: basics" }), "Get a first job · Own words: basics");
});
