import { test } from "node:test";
import assert from "node:assert/strict";
import type { ClarityAttempt, CommunicationScenario, EvaluateResponse } from "../types";
import { compareAttempts } from "./compare";

const scenario: CommunicationScenario = {
  id: "scenario-1",
  title: "Budget overrun",
  situation: "A stakeholder at Example Co asks why the budget moved.",
  characters: ["You (project lead)", "Sam (finance partner)"],
  goal: "Explain the overrun and the fix.",
  constraints: [],
  prompt_to_user: "What do you say?",
  ideal_length_seconds: 30,
  difficulty: "medium",
};

function attempt(opts: {
  score: number;
  words: number;
  fillers?: string[];
  redundant?: string[];
}): ClarityAttempt {
  const evaluation: EvaluateResponse = {
    scenario,
    user_response: "placeholder",
    analysis: {
      verbosity: "moderate",
      word_count: opts.words,
      filler_words: opts.fillers ?? [],
      redundant_phrases: opts.redundant ?? [],
      clarity: "good",
      goal_achievement: 0.5,
      tone_fit: 0.5,
      core_message: "The overrun is 10 percent.",
      scenario_fit_note: "Fits.",
      point_first: false,
    },
    feedback: {
      score: opts.score,
      what_worked: [],
      what_to_cut: [],
      what_to_add: [],
      rewrite_suggestion: "",
      one_principle: "",
      coach_message: "",
    },
    status: "success",
  };
  return { response: "placeholder", evaluation };
}

test("happy path: an improved second attempt shows score and length changes", () => {
  const before = attempt({ score: 4, words: 120 });
  const after = attempt({ score: 7, words: 60 });
  const change = compareAttempts(before, after);
  assert.equal(change.scoreDelta, 3);
  assert.equal(change.wordsDelta, -60);
});

test("a worse attempt gives negative deltas", () => {
  const change = compareAttempts(attempt({ score: 8, words: 50 }), attempt({ score: 5, words: 90 }));
  assert.equal(change.scoreDelta, -3);
  assert.equal(change.wordsDelta, 40);
});

test("filler words removed and added are reported, ignoring case and spacing", () => {
  const before = attempt({ score: 5, words: 40, fillers: ["Um", "basically", " like "] });
  const after = attempt({ score: 6, words: 35, fillers: ["basically", "actually"] });
  const change = compareAttempts(before, after);
  assert.deepEqual(change.fillersRemoved, ["um", "like"]);
  assert.deepEqual(change.fillersAdded, ["actually"]);
});

test("redundant phrases: counts only those no longer present", () => {
  const before = attempt({ score: 5, words: 40, redundant: ["as I said", "in summary", "in summary"] });
  const after = attempt({ score: 6, words: 35, redundant: ["in summary"] });
  assert.equal(compareAttempts(before, after).redundantRemoved, 1);
});

test("identical attempts show no change", () => {
  const same = () => attempt({ score: 6, words: 70, fillers: ["so"], redundant: ["again"] });
  assert.deepEqual(compareAttempts(same(), same()), {
    scoreDelta: 0,
    wordsDelta: 0,
    fillersRemoved: [],
    fillersAdded: [],
    redundantRemoved: 0,
  });
});

test("empty state: attempts with no fillers or redundancy report nothing", () => {
  const change = compareAttempts(attempt({ score: 2, words: 10 }), attempt({ score: 2, words: 10, fillers: ["", "  "] }));
  assert.deepEqual(change.fillersRemoved, []);
  assert.deepEqual(change.fillersAdded, []);
  assert.equal(change.redundantRemoved, 0);
});
