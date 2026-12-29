// Tests for the input rules in types/index.ts: what the server accepts and what it rejects.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CreateRoadmapInputSchema,
  ExpandNodeInputSchema,
  MAX_EXPAND_COUNT,
  NewNodeInputSchema,
  NodeTitleInputSchema,
  RoadmapRequestSchema,
} from "./index";

const req = (overrides: Record<string, unknown> = {}) => ({
  subject: "Music theory",
  start_level: "Beginner",
  target_level: "Expert",
  ...overrides,
});

test("RoadmapRequestSchema trims the subject and fills in the defaults", () => {
  const parsed = RoadmapRequestSchema.parse(req({ subject: "  Music theory  " }));
  assert.equal(parsed.subject, "Music theory");
  assert.equal(parsed.mode, "detailed");
  assert.equal(parsed.persona_style, "industry expert");
  assert.equal(parsed.user_instructions, "");
});

test("RoadmapRequestSchema rejects invalid input", () => {
  const cases: Array<[string, Record<string, unknown>]> = [
    ["empty subject", { subject: "" }],
    ["whitespace-only subject", { subject: "    " }],
    ["subject over 200 characters", { subject: "x".repeat(201) }],
    ["missing start level", { start_level: "" }],
    ["unknown mode", { mode: "long" }],
    ["instructions over 2000 characters", { user_instructions: "x".repeat(2001) }],
  ];
  for (const [label, overrides] of cases) {
    assert.equal(RoadmapRequestSchema.safeParse(req(overrides)).success, false, label);
  }
});

test("RoadmapRequestSchema accepts the length limits exactly", () => {
  assert.equal(RoadmapRequestSchema.safeParse(req({ subject: "x".repeat(200) })).success, true);
  assert.equal(RoadmapRequestSchema.safeParse(req({ user_instructions: "x".repeat(2000) })).success, true);
});

test("ExpandNodeInputSchema accepts 'best fit' (null) and counts up to the maximum", () => {
  const ok: Array<[string, unknown]> = [
    ["best fit", null],
    ["one point", 1],
    ["maximum", MAX_EXPAND_COUNT],
  ];
  for (const [label, count] of ok) {
    assert.equal(ExpandNodeInputSchema.safeParse({ path: ["a"], count, focus: "" }).success, true, label);
  }
});

test("ExpandNodeInputSchema rejects bad counts and paths", () => {
  const bad: Array<[string, unknown, string[]]> = [
    ["zero points", 0, ["a"]],
    ["above the maximum", MAX_EXPAND_COUNT + 1, ["a"]],
    ["fractional count", 1.5, ["a"]],
    ["empty path", null, []],
    ["path deeper than 50", null, Array.from({ length: 51 }, (_, i) => `p${i}`)],
  ];
  for (const [label, count, path] of bad) {
    assert.equal(ExpandNodeInputSchema.safeParse({ path, count, focus: "" }).success, false, label);
  }
});

test("ExpandNodeInputSchema defaults the focus to an empty string", () => {
  assert.equal(ExpandNodeInputSchema.parse({ path: ["a"], count: null }).focus, "");
});

test("NodeTitleInputSchema requires a non-empty title", () => {
  assert.equal(NodeTitleInputSchema.safeParse("").success, false);
  assert.equal(NodeTitleInputSchema.safeParse("Scales").success, true);
});

test("NewNodeInputSchema requires an id of 1 to 100 characters and a title", () => {
  assert.equal(NewNodeInputSchema.safeParse({ id: "", title: "Scales" }).success, false);
  assert.equal(NewNodeInputSchema.safeParse({ id: "x".repeat(101), title: "Scales" }).success, false);
  assert.equal(NewNodeInputSchema.safeParse({ id: "x".repeat(100), title: "Scales" }).success, true);
  assert.equal(NewNodeInputSchema.safeParse({ id: "n1", title: "" }).success, false);
});

test("CreateRoadmapInputSchema rejects blank main points and too many of them", () => {
  const base = {
    subject: "Piano",
    start_level: "Beginner",
    target_level: "Advanced",
    mode: "detailed",
    persona_style: "teacher",
    user_instructions: "",
    persona: "A patient teacher.",
  };
  assert.equal(CreateRoadmapInputSchema.safeParse({ ...base, main_topics: ["Scales", "  "] }).success, false);
  assert.equal(CreateRoadmapInputSchema.safeParse({ ...base, main_topics: Array(201).fill("Scales") }).success, false);
  assert.equal(CreateRoadmapInputSchema.safeParse({ ...base, main_topics: Array(200).fill("Scales") }).success, true);
});
