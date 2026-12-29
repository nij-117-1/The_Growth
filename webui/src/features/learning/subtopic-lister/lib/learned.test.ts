// src/features/learning/subtopic-lister/lib/learned.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatLearned, summarizeLearned } from "./learned";

test("happy path: finished titles at every depth are collected depth-first, per subject", () => {
  const roadmaps = [
    {
      subject: "Networking",
      main_topics: [
        {
          title: "Basics",
          done: true,
          subtopics: [
            { title: "IP addressing", done: true },
            { title: "Subnets", done: false, subtopics: [{ title: "CIDR", done: true }] },
          ],
        },
        { title: "Routing", done: false },
      ],
    },
  ];

  assert.deepEqual(summarizeLearned(roadmaps), [
    { subject: "Networking", items: ["Basics", "IP addressing", "CIDR"] },
  ]);
});

test("empty state: no roadmaps, or nothing finished, gives no subjects", () => {
  assert.deepEqual(summarizeLearned([]), []);
  assert.deepEqual(
    summarizeLearned([{ subject: "Pottery", main_topics: [{ title: "Clay", done: false, subtopics: [] }] }]),
    [],
  );
});

test("a roadmap with a finished subtopic under an unfinished parent still counts that subtopic", () => {
  const roadmaps = [
    {
      subject: "Cooking",
      main_topics: [{ title: "Sauces", done: false, subtopics: [{ title: "Roux", done: true }] }],
    },
  ];

  assert.deepEqual(summarizeLearned(roadmaps), [{ subject: "Cooking", items: ["Roux"] }]);
});

test("a node with no subtopics field is handled", () => {
  const roadmaps = [{ subject: "Chess", main_topics: [{ title: "Openings", done: true }] }];

  assert.deepEqual(summarizeLearned(roadmaps), [{ subject: "Chess", items: ["Openings"] }]);
});

test("formatLearned writes one line per subject with items joined by semicolons", () => {
  assert.equal(
    formatLearned([
      { subject: "Networking", items: ["Basics", "CIDR"] },
      { subject: "Chess", items: ["Openings"] },
    ]),
    "Networking: Basics; CIDR\nChess: Openings",
  );
  assert.equal(formatLearned([]), "");
});
