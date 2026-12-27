// src/features/practice/foresight-trainer/lib/session.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { ForesightSession } from "../types";
import {
  CUSTOM_OPTION_ID,
  decisionMessage,
  isReadyToCommit,
  missingForCommit,
  sceneMessage,
  transcriptMarkdown,
} from "./session";

type Draft = ForesightSession["draft"];

const EMPTY: Draft = { optionId: null, customChoice: "", reasoning: "" };

describe("isReadyToCommit", () => {
  it("is ready when an option and reasoning are both given (happy path)", () => {
    assert.equal(isReadyToCommit({ ...EMPTY, optionId: "a", reasoning: "Because the risk is low" }), true);
  });

  it("is not ready on an empty draft (empty state)", () => {
    assert.equal(isReadyToCommit(EMPTY), false);
  });

  it("is not ready with an option but no reasoning (error path)", () => {
    assert.equal(isReadyToCommit({ ...EMPTY, optionId: "a" }), false);
  });

  it("needs typed text for a custom option, not just the custom id (skill rule of the composer)", () => {
    assert.equal(isReadyToCommit({ ...EMPTY, optionId: CUSTOM_OPTION_ID, reasoning: "Why" }), false);
    assert.equal(
      isReadyToCommit({ ...EMPTY, optionId: CUSTOM_OPTION_ID, customChoice: "Wait", reasoning: "Why" }),
      true,
    );
  });
});

describe("missingForCommit", () => {
  it("returns null when the draft is ready", () => {
    assert.equal(missingForCommit({ ...EMPTY, optionId: "b", reasoning: "Reason" }), null);
  });

  it("names the first gap: no option chosen (error path)", () => {
    assert.equal(missingForCommit(EMPTY), "Pick an option, or write your own, to continue.");
  });

  it("names the custom option when it is empty", () => {
    assert.equal(
      missingForCommit({ ...EMPTY, optionId: CUSTOM_OPTION_ID }),
      "Write your own option to continue.",
    );
  });

  it("names the reasoning when only the option is set", () => {
    assert.equal(missingForCommit({ ...EMPTY, optionId: "a" }), "Add your reasoning to continue.");
  });
});

describe("chat text", () => {
  it("labels the scene and the decision", () => {
    assert.equal(sceneMessage(2, { scene_narrative: "The bridge creaks." } as never), "**Scene 2**\n\nThe bridge creaks.");
    assert.equal(decisionMessage("Wait", "The tide turns"), "**Decision:** Wait\n\nThe tide turns");
  });
});

describe("transcriptMarkdown", () => {
  const base = {
    scenario: {
      theme: "harbour",
      role: "pilot",
      setting: "coast",
      difficulty: "easy",
      stakes: "low",
      max_scenes: 3,
    },
    report: null,
    history: [],
    log: [
      { role: "assistant", content: "**Scene 1**\n\nFog rolls in." },
      { role: "user", content: "**Decision:** Anchor\n\nSafer." },
    ],
  } as unknown as ForesightSession;

  it("writes the title, settings, and story in order (happy path)", () => {
    const md = transcriptMarkdown(base);
    assert.match(md, /^# Foresight scenario: harbour/);
    assert.match(md, /- Your role: pilot/);
    assert.match(md, /### Scene 1\n\nFog rolls in\./);
    assert.match(md, /### Your decision in scene 1\n\n\*\*Decision:\*\* Anchor/);
  });

  it("has no scores section before any decision is scored (empty state)", () => {
    assert.doesNotMatch(transcriptMarkdown(base), /## Scores/);
  });

  it("lists each scored scene when there is history", () => {
    const withScores = {
      ...base,
      history: [{ scene_number: 1, overall_score: 7.25, choice_made: "Anchor" }],
    } as unknown as ForesightSession;
    assert.match(transcriptMarkdown(withScores), /- Scene 1: 7\.3\/10 \(Anchor\)/);
  });
});
