/**
 * Tests for the review-to-Markdown builder. Pure. Run with:
 *   node /tmp/opencode/run-test.cjs src/features/practice/joke-coach/lib/review.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Appropriateness, JokeReview } from "../types";
import { reviewMarkdown } from "./review";

const fullReview: JokeReview = {
  how_it_works: "The setup builds a cat expectation.   The turn lands on the bowl.",
  strengths: ["The opening line sets up the cat"],
  weaknesses: ["The middle is slow", "Two punchlines compete"],
  rewritten_joke: "My cat judges me. Then she knocks my mug off the desk.",
  changes_made: ["Cut the middle", "Kept one punchline"],
  delivery_tips: ["Pause before the mug"],
  risks: ["Pet owners may find it relatable"],
  backup_punchline: "She has seen worse.",
  humor_score: 6.25,
  originality_score: 4,
  delivery_score: 7.5,
  appropriateness: "all-ages",
  predicted_response: "solid-laugh",
  overall_score: 6,
};

test("happy path: section headings come in the order the cards expect", () => {
  const headings = reviewMarkdown(fullReview)
    .split("\n\n")
    .filter((block) => block.startsWith("#") || block.startsWith("**"));
  assert.deepEqual(headings, [
    "## Fix first",
    "## Keep",
    "## How to tell the stronger version",
    "**If it gets silence:** She has seen worse.",
    "## More detail",
    "### What changed in the rewrite",
    "### Risks in the room",
    "### Why it works (or does not)",
    "### Scores for your version",
  ]);
});

test("list items become one line each, with whitespace collapsed", () => {
  const md = reviewMarkdown(fullReview);
  assert.match(md, /## Fix first\n\n- The middle is slow\n- Two punchlines compete/);
  assert.match(md, /The setup builds a cat expectation\. The turn lands on the bowl\./);
});

test("scores show one decimal place and the content level is readable", () => {
  const md = reviewMarkdown(fullReview);
  assert.match(md, /- Humor: 6\.3\/10/);
  assert.match(md, /- Originality: 4\.0\/10/);
  assert.match(md, /- Ease of delivery: 7\.5\/10/);
  assert.match(md, /- Content level: All ages/);
});

test("model text cannot add headings or break a card", () => {
  const md = reviewMarkdown({
    ...fullReview,
    weaknesses: ["## Injected heading\nsecond line"],
    risks: ["  \n  "],
  });
  assert.doesNotMatch(md, /^## Injected heading$/m);
  assert.match(md, /^- ## Injected heading second line$/m);
  // A blank item is dropped, so the empty fallback is used.
  assert.match(md, /### Risks in the room\n\nNo clear risks\./);
});

test("empty lists fall back to the plain-language defaults", () => {
  const md = reviewMarkdown({
    ...fullReview,
    weaknesses: [],
    strengths: [],
    delivery_tips: [],
    changes_made: [],
    risks: [],
  });
  assert.match(md, /## Fix first\n\nNothing major\./);
  assert.match(md, /## Keep\n\nNothing stands out yet\./);
  assert.match(md, /## How to tell the stronger version\n\nSay it plainly and pause before the punchline\./);
  assert.match(md, /### What changed in the rewrite\n\nNo changes listed\./);
  assert.match(md, /### Risks in the room\n\nNo clear risks\./);
});

test("boundary: a blank backup punchline removes the silence line", () => {
  const md = reviewMarkdown({ ...fullReview, backup_punchline: "   " });
  assert.doesNotMatch(md, /If it gets silence/);
  assert.match(md, /## Keep[\s\S]*## How to tell the stronger version\n\n[\s\S]*## More detail/);
});

test("boundary: scores at the 0 and 10 limits format cleanly", () => {
  const md = reviewMarkdown({ ...fullReview, humor_score: 0, originality_score: 10, delivery_score: 0 });
  assert.match(md, /- Humor: 0\.0\/10/);
  assert.match(md, /- Originality: 10\.0\/10/);
  assert.match(md, /- Ease of delivery: 0\.0\/10/);
});

test("every appropriateness level is humanised", () => {
  const cases: [Appropriateness, string][] = [
    ["all-ages", "All ages"],
    ["teen", "Teen"],
    ["mature", "Mature"],
    ["nsfw", "Nsfw"],
  ];
  for (const [level, label] of cases) {
    assert.match(reviewMarkdown({ ...fullReview, appropriateness: level }), new RegExp(`Content level: ${label}$`, "m"));
  }
});
