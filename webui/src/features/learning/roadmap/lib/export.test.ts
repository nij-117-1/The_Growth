// Tests for the Markdown export of a roadmap (export.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Roadmap } from "../types";
import { roadmapAsMarkdown } from "./export";

const base = { subject: "Piano", start_level: "Beginner", target_level: "Advanced" };

test("an empty roadmap exports just the title and the level range (empty state)", () => {
  assert.equal(roadmapAsMarkdown({ ...base, main_topics: [] } as unknown as Roadmap), "# Piano\n\nBeginner to Advanced");
});

test("the export shows done state, milestones, and nested subpoints with indentation", () => {
  const roadmap = {
    ...base,
    main_topics: [
      {
        id: "p1",
        title: "Scales",
        done: true,
        milestone: "Play two octaves",
        subtopics: [
          { id: "s1", title: "C major", done: true, subtopics: [{ id: "s2", title: "G major", done: false, subtopics: [] }] },
        ],
      },
      { id: "p2", title: "Chords", done: false, subtopics: [] },
    ],
  } as unknown as Roadmap;

  assert.equal(
    roadmapAsMarkdown(roadmap),
    [
      "# Piano",
      "",
      "Beginner to Advanced",
      "",
      "## 1. Scales (done)",
      "",
      "Milestone: Play two octaves",
      "",
      "- [x] C major",
      "  - [ ] G major",
      "",
      "## 2. Chords",
    ].join("\n"),
  );
});
