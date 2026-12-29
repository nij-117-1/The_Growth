import { test } from "node:test";
import assert from "node:assert/strict";
import { sessionToMarkdown } from "./export";
import type { TranscriptSession } from "../types";

const base = (overrides: Partial<TranscriptSession> = {}): TranscriptSession => ({
  id: "ses-1",
  title: "Budget call",
  createdAt: "2026-12-29T10:00:00.000Z",
  updatedAt: "2026-12-29T10:30:00.000Z",
  notes: null,
  segments: [
    { index: 0, text: "We agreed the budget.", language: "en", createdAt: "2026-12-29T10:00:00.000Z" },
    { index: 1, text: "Sam will send the sheet.", language: "en", createdAt: "2026-12-29T10:01:00.000Z" },
  ],
  ...overrides,
});

test("happy path: without notes, the file is the title and the transcript", () => {
  assert.equal(
    sessionToMarkdown(base()),
    "# Budget call\n\n## Transcript\n\nWe agreed the budget.\n\nSam will send the sheet.\n",
  );
});

test("with notes: summary and lists come before the transcript, empty lists are left out", () => {
  const md = sessionToMarkdown(
    base({
      notes: {
        summary: "Agreed the budget.",
        keyPoints: ["Budget is fixed"],
        actionItems: ["Send the sheet"],
        openQuestions: [],
        generatedAt: "2026-12-29T10:31:00.000Z",
      },
    }),
  );
  assert.equal(
    md,
    [
      "# Budget call",
      "",
      "## Summary (AI-generated)",
      "",
      "Agreed the budget.",
      "",
      "## Key points",
      "",
      "- Budget is fixed",
      "",
      "## Action items",
      "",
      "- Send the sheet",
      "",
      "## Transcript",
      "",
      "We agreed the budget.",
      "",
      "Sam will send the sheet.",
      "",
    ].join("\n"),
  );
  assert.ok(!md.includes("Open questions"));
});

test("empty state: a session with no speech still exports its heading", () => {
  assert.equal(sessionToMarkdown(base({ segments: [] })), "# Budget call\n\n## Transcript\n\n\n");
});
