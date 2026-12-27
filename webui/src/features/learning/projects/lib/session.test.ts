// Checks the pure helpers behind the Project Recommender: the feedback text sent to the model
// for "Not for me" reasons, and the plain-text brief for copying one idea.
import test from "node:test";
import assert from "node:assert/strict";
import { feedbackNotes, projectBrief, type RejectedIdea } from "./session";
import type { ProjectRecommendation } from "../types";
import { MAX_FEEDBACK_CHARS } from "../types";

const idea = (title: string, reason = "Too easy"): RejectedIdea => ({ title, reason });

const project = (overrides: Partial<ProjectRecommendation> = {}): ProjectRecommendation =>
  ({
    title: "Expense tracker CLI",
    description: "A small command-line tool that logs and totals expenses.",
    key_concepts: ["file IO", "argparse"],
    estimated_hours: 6,
    prerequisites: ["Python basics"],
    deliverables: ["working CLI tool"],
    stretch_goals: ["add CSV export"],
    ...overrides,
  }) as ProjectRecommendation;

test("feedbackNotes: empty state returns an empty string", () => {
  assert.equal(feedbackNotes([]), "");
});

test("feedbackNotes: happy path lists each rejection with its reason, in order", () => {
  const text = feedbackNotes([idea("Todo app", "Too easy"), idea("Chat server", "Too hard")]);
  assert.equal(text, '- "Todo app" was rejected: Too easy\n- "Chat server" was rejected: Too hard');
});

test("feedbackNotes: keeps only the 20 most recent rejections", () => {
  const rejected = Array.from({ length: 25 }, (_, i) => idea(`Idea ${i}`));
  const lines = feedbackNotes(rejected).split("\n");
  assert.equal(lines.length, 20);
  assert.match(lines[0], /Idea 5"/);
  assert.match(lines[19], /Idea 24"/);
});

test("feedbackNotes: cuts long titles to 120 characters with an ellipsis", () => {
  const long = "x".repeat(300);
  const text = feedbackNotes([idea(long)]);
  assert.ok(text.includes(`${"x".repeat(119)}…`));
  assert.ok(!text.includes("x".repeat(120)));
});

test("feedbackNotes: stays under the server's character limit and keeps the newest lines", () => {
  const rejected = Array.from({ length: 20 }, (_, i) => idea(`${"y".repeat(115)} ${i}`, "Not what I want"));
  const text = feedbackNotes(rejected);
  assert.ok(text.length <= MAX_FEEDBACK_CHARS);
  assert.ok(text.endsWith('Not what I want'));
  assert.ok(text.includes(" 19\""));
});

test("projectBrief: happy path includes title, description, hours and each list", () => {
  const brief = projectBrief(project());
  assert.match(brief, /^Expense tracker CLI\n/);
  assert.match(brief, /Estimated time: 6 hours/);
  assert.match(brief, /Key concepts:\n- file IO\n- argparse/);
  assert.match(brief, /Deliverables:\n- working CLI tool/);
  assert.match(brief, /Stretch goals:\n- add CSV export/);
});

test("projectBrief: empty lists and no hours leave out their headings", () => {
  const brief = projectBrief(
    project({ estimated_hours: null as unknown as number, key_concepts: [], prerequisites: [], deliverables: [], stretch_goals: [] }),
  );
  assert.equal(brief, "Expense tracker CLI\nA small command-line tool that logs and totals expenses.");
});
