// Tests for the Markdown debrief: sections, empty states, and that the hidden side is shown only when given.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { EvaluateSessionResponse, InternalPosition, NegotiationScenario } from "../types";
import { reportMarkdown } from "./report";

const scenario: NegotiationScenario = {
  title: "Office move",
  context: "A small firm is moving.",
  your_role: "Operations lead",
  your_goal: "PRIVATE-TRAINEE-GOAL",
  your_constraints: "PRIVATE-TRAINEE-LIMIT",
  opponent_role: "Landlord",
  opponent_goal: "Keep the tenant for five years",
  opponent_constraints: "Cannot drop rent below the floor",
  key_issues: ["rent"],
  starting_stance_opponent: "Let us start.",
  your_walk_away: "PRIVATE-WALK-AWAY",
};

const report: EvaluateSessionResponse = {
  overall_score: 72,
  scores_by_category: {
    preparation: 7,
    communication: 8,
    strategy: 6,
    listening: 7,
    problem_solving: 6,
    flexibility: 7,
  },
  strengths: ["Stayed calm", "Asked open questions"],
  areas_for_improvement: ["Anchor earlier"],
  key_takeaways: ["Trade time for money"],
  suggested_resources: ["Getting to Yes"],
  moments: [{ you_said: "  We   can\nonly   go   so   far. ", try_instead: "What would make term work?", why: "Opens a trade." }],
  status: "success",
};

const position: InternalPosition = {
  satisfaction: 7,
  willingness_to_concede: "medium",
  concessions_made: ["Shorter term"],
  key_demands: ["Rent floor"],
};

test("the debrief has the six sections in order when every part is filled", () => {
  const markdown = reportMarkdown(report, scenario, position);
  const headings = [...markdown.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
  assert.deepEqual(headings, [
    "Lines to try next time",
    "What you did well",
    "Work on next",
    "What they were really after",
    "Remember",
    "Further reading (AI-suggested, check it exists)",
  ]);
});

test("a moment title is flattened to one line", () => {
  const markdown = reportMarkdown(report, scenario, position);
  assert.match(markdown, /^### “We can only go so far\.”$/m);
});

test("the hidden section is left out when no position is given", () => {
  const markdown = reportMarkdown(report, scenario);
  assert.equal(markdown.includes("What they were really after"), true);
  assert.equal(markdown.includes("Their satisfaction"), false);
  assert.equal(markdown.includes("What they gave up"), false);
});

test("the hidden section shows the opponent's goal, concessions and satisfaction when given", () => {
  const markdown = reportMarkdown(report, scenario, position);
  assert.match(markdown, /\*\*Their goal:\*\* Keep the tenant for five years/);
  assert.match(markdown, /\*\*What they gave up:\*\*\n\n- Shorter term/);
  assert.match(markdown, /\*\*Their satisfaction at the end:\*\* 7\/10/);
});

test("the trainee's own private brief never appears in the debrief", () => {
  const markdown = reportMarkdown(report, scenario, position);
  assert.equal(markdown.includes("PRIVATE-TRAINEE-GOAL"), false);
  assert.equal(markdown.includes("PRIVATE-TRAINEE-LIMIT"), false);
  assert.equal(markdown.includes("PRIVATE-WALK-AWAY"), false);
});

test("empty lists and missing moments drop their sections rather than leaving empty headings", () => {
  const sparse: EvaluateSessionResponse = {
    ...report,
    moments: undefined,
    strengths: [],
    areas_for_improvement: [],
    key_takeaways: [],
    suggested_resources: [],
  };
  const markdown = reportMarkdown(sparse, scenario);
  assert.equal(markdown.includes("Lines to try next time"), false);
  assert.equal(markdown.includes("What you did well"), false);
  assert.equal(markdown.includes("Work on next"), false);
  assert.equal(markdown.includes("Remember"), false);
  assert.equal(markdown.includes("Further reading"), false);
  assert.match(markdown, /^## What they were really after/);
});
