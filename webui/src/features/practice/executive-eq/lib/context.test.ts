import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { ExecutiveEqSession } from "../types";
import { characterSheet, meetingContext } from "./context";

const session = (overrides: { npc?: Record<string, string>; chatHistory?: ExecutiveEqSession["chatHistory"] } = {}): ExecutiveEqSession =>
  ({
    scenario: {
      id: "s1",
      scenario_title: "Board Review",
      setting_description: "A quiet room.",
      npc_profile: overrides.npc ?? {
        name: "Ada Example",
        title: "CFO",
        personality: "Measured",
        hidden_motive: "wants a delay",
        tell: "taps a pen",
      },
      initial_stakes: "The budget.",
      opening_hook: "Shall we begin?",
      user_role: "VP of Sales",
      narrative_arc: "Get budget approved",
      learning_focus: "assertive_silence",
      difficulty_level: "Seasoned Exec",
      status: "success",
    },
    narrativeArc: "Get budget approved",
    chatHistory: overrides.chatHistory ?? [],
    log: [],
    grades: [],
    coach: null,
    draft: "",
    scenarioContext: "The room is tense.",
    npcLastStatement: "Shall we begin?",
  }) as ExecutiveEqSession;

describe("characterSheet", () => {
  test("names the NPC with title and includes the user's role and difficulty", () => {
    const sheet = characterSheet(session());
    assert.match(sheet, /^You are Ada Example, CFO\./);
    assert.match(sheet, /Hidden motive: wants a delay/);
    assert.match(sheet, /Tell: taps a pen/);
    assert.match(sheet, /The user's role: VP of Sales\./);
    assert.match(sheet, /Difficulty: Seasoned Exec\./);
  });

  test("missing name and title fall back to a generic counterpart with no comma", () => {
    const sheet = characterSheet(session({ npc: {} }));
    assert.match(sheet, /^You are the counterpart\.$/m);
  });

  test("optional traits that are absent or empty are left out", () => {
    const sheet = characterSheet(session({ npc: { name: "Ada Example", personality: "", tell: "" } }));
    assert.doesNotMatch(sheet, /Personality:/);
    assert.doesNotMatch(sheet, /Tell:/);
    assert.doesNotMatch(sheet, /Hidden motive:/);
  });

  test("an empty name is not printed as a blank name", () => {
    const sheet = characterSheet(session({ npc: { name: "", title: "CFO" } }));
    assert.doesNotMatch(sheet, /You are \s*,?\s*CFO/);
    assert.doesNotMatch(sheet, /^You are \.$/m);
  });
});

describe("meetingContext", () => {
  test("includes the hidden motive for the coach", () => {
    const text = meetingContext(session(), true);
    assert.match(text, /Counterpart's hidden motive: wants a delay/);
  });

  test("leaves the hidden motive out for reply suggestions", () => {
    const text = meetingContext(session(), false);
    assert.doesNotMatch(text, /hidden motive/i);
    assert.doesNotMatch(text, /wants a delay/);
  });

  test("empty state: with no chat, the recent conversation section is empty", () => {
    const lines = meetingContext(session(), true).split("\n");
    assert.equal(lines.at(-1), "Recent conversation:");
  });

  test("shows only the last six lines of the chat, labelled by speaker", () => {
    const chatHistory = Array.from({ length: 8 }, (_, index) => ({
      role: index % 2 === 0 ? "npc" : "user",
      content: `line ${index}`,
    }));
    const text = meetingContext(session({ chatHistory }), true);
    assert.doesNotMatch(text, /line 0\b/);
    assert.doesNotMatch(text, /line 1\b/);
    assert.match(text, /NPC: line 2\b/);
    assert.match(text, /User: line 3\b/);
    assert.match(text, /User: line 7\b/);
  });

  test("boundary: exactly six chat lines are all shown", () => {
    const chatHistory = Array.from({ length: 6 }, (_, index) => ({ role: "user", content: `turn ${index}` }));
    const text = meetingContext(session({ chatHistory }), false);
    for (let index = 0; index < 6; index++) assert.match(text, new RegExp(`User: turn ${index}\\n|User: turn ${index}$`, "m"));
  });

  test("includes the user's role, goal, stakes and scene", () => {
    const text = meetingContext(session(), false);
    assert.match(text, /User's role: VP of Sales/);
    assert.match(text, /User's strategic goal: Get budget approved/);
    assert.match(text, /Stakes: The budget\./);
    assert.match(text, /Scene now: The room is tense\./);
  });
});
