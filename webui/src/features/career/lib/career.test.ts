/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/career/lib/career.test.ts')" */
import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY_CV, type Application } from "../types";
import { cvMarkdown, followUpsDue, interviewFocus, leftToDo, normalizeCareer, toolFor } from "./board";
import { choose } from "./chooser";

const app: Application = { id: "a", company: "Acme", role: "Clerk", status: "applied", appliedOn: "2026-01-01", followUpOn: "2026-01-08", asked: "Why us?", wentWell: "", hard: "" };

test("follow-ups are due on their day and never for closed ones", () => {
  assert.equal(followUpsDue([app], "2026-01-07").length, 0);
  assert.equal(followUpsDue([app], "2026-01-08").length, 1);
  assert.equal(followUpsDue([{ ...app, status: "closed" }], "2026-02-01").length, 0);
});

test("the CV holds only what was written or chosen", () => {
  const text = cvMarkdown({ ...EMPTY_CV, name: "Sam", include: ["1"] }, ["Excel"], [{ id: "1", text: "Ran a stall" }, { id: "2", text: "Hidden" }]);
  assert.match(text, /# Sam/);
  assert.match(text, /- Excel/);
  assert.match(text, /- Ran a stall/);
  assert.doesNotMatch(text, /Hidden|Experience|Education/);
});

test("what is left", () => {
  assert.equal(leftToDo(null, EMPTY_CV, 0).length, 3);
  const target = { id: "t", role: "Clerk", skills: [{ id: "s", name: "Excel", status: "show" as const, proof: "" }] };
  assert.deepEqual(leftToDo(target, { ...EMPTY_CV, name: "S", summary: "x" }, 1), []);
});

test("notes feed the mock interview, bad records are dropped", () => {
  assert.match(interviewFocus(app), /Why us\?/);
  assert.equal(normalizeCareer({ applications: [app, { id: "x" }] }).applications.length, 1);
  assert.equal(toolFor("Salary talks").href, "/communicate/negotiation");
});

test("the chooser gives three, the chosen interest first", () => {
  const picks = choose(["hands"], 3, false);
  assert.equal(picks.length, 3);
  assert.equal(picks[0].interest, "hands");
});
