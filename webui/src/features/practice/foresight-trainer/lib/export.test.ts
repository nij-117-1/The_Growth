// src/features/practice/foresight-trainer/lib/export.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { ForesightSession, ProgressReport } from "../types";
import { CUSTOM_OPTION_ID, missingForCommit, reportMarkdown, storyMarkdown, transcriptMarkdown } from "./session";

const report: ProgressReport = {
  overall_growth: "You slowed down.",
  score_trend: "Up from 5 to 7.",
  dominant_pattern: "Acts first.",
  underused_strengths: ["Listens well", "Plans ahead"],
  critical_blind_spot: "Ignores cost.",
  best_moment: "Scene 2 pause.",
  recommended_focus: "Ask about cost first.",
  archetype: "Planner",
  skill_assessment: "competent",
};

describe("reportMarkdown", () => {
  it("lists underused strengths as bullets, then the score trend (happy path)", () => {
    const md = reportMarkdown(report);
    assert.match(md, /### Underused strengths\n\n- Listens well\n- Plans ahead\n/);
    assert.ok(md.indexOf("### Underused strengths") < md.indexOf("### Score trend"));
    assert.match(md, /## Work on next\n\nAsk about cost first\./);
  });

  it("leaves out the strengths heading when there are none (empty state)", () => {
    assert.doesNotMatch(reportMarkdown({ ...report, underused_strengths: [] }), /Underused strengths/);
  });
});

describe("storyMarkdown", () => {
  it("is empty for an empty log (empty state)", () => {
    assert.equal(storyMarkdown([]), "");
  });

  it("separates each message with a rule (happy path)", () => {
    const log = [
      { role: "assistant", content: "**Scene 1**\n\nFog." },
      { role: "user", content: "**Decision:** Anchor\n\nSafe." },
    ] as ForesightSession["log"];
    assert.equal(storyMarkdown(log), "**Scene 1**\n\nFog.\n\n---\n\n**Decision:** Anchor\n\nSafe.");
  });
});

describe("transcriptMarkdown with a finished report", () => {
  const session = {
    scenario: { theme: "harbour", role: "pilot", setting: "coast", difficulty: "beginner", stakes: "low", max_scenes: 2 },
    report,
    history: [],
    log: [
      { role: "assistant", content: "**Scene 1**\n\nFog." },
      { role: "user", content: "**Decision:** Anchor\n\nSafe." },
      { role: "assistant", content: "**Scene 2**\n\nRain." },
    ],
  } as unknown as ForesightSession;

  it("shows the archetype line and the report sections (happy path)", () => {
    const md = transcriptMarkdown(session);
    assert.match(md, /\*\*Archetype:\*\* Planner \(competent\)/);
    assert.match(md, /## How you grew/);
  });

  it("numbers the scenes in order and strips the scene label from the body (boundary)", () => {
    const md = transcriptMarkdown(session);
    assert.match(md, /### Scene 1\n\nFog\./);
    assert.match(md, /### Your decision in scene 1/);
    assert.match(md, /### Scene 2\n\nRain\./);
    assert.doesNotMatch(md, /\*\*Scene \d\*\*/);
  });
});

describe("missingForCommit with blank text (boundary)", () => {
  const empty = { optionId: null, customChoice: "", reasoning: "" };

  it("treats blank reasoning as missing", () => {
    assert.equal(missingForCommit({ ...empty, optionId: "a", reasoning: "   " }), "Add your reasoning to continue.");
  });

  it("treats a blank custom option as missing", () => {
    assert.equal(
      missingForCommit({ ...empty, optionId: CUSTOM_OPTION_ID, customChoice: "   ", reasoning: "Why" }),
      "Write your own option to continue.",
    );
  });
});
