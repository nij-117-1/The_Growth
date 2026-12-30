import { test } from "node:test";
import assert from "node:assert/strict";
import { conversationProgress, progressLine } from "./progress";
import type { RoleplayCoachFeedback, RoleplayUiMessage } from "../types";

const feedback = (fluency_score: number, is_goal_achieved = false): RoleplayCoachFeedback => ({
  linguistic_critique: "",
  fluency_score,
  suggested_strategies: [],
  is_goal_achieved,
});

const user = (content: string): RoleplayUiMessage => ({ role: "user", content });
const reply = (content: string, score?: number, goal = false): RoleplayUiMessage => ({
  role: "assistant",
  content,
  feedback: score === undefined ? undefined : feedback(score, goal),
});

test("an empty chat has no lines, no average and no goal", () => {
  assert.deepEqual(conversationProgress([]), { learnerLines: 0, coachedLines: 0, averageFluency: null, goalReached: false });
  assert.equal(progressLine(conversationProgress([])), "");
});

test("counts learner lines and averages coach fluency to one decimal", () => {
  const chat = [
    user("Bonjour"),
    reply("Bonjour !", 7),
    user("Un café"),
    reply("Tout de suite.", 8),
    user("Merci"),
    reply("Bonne journée.", 9),
  ];
  const progress = conversationProgress(chat);
  assert.equal(progress.learnerLines, 3);
  assert.equal(progress.coachedLines, 3);
  assert.equal(progress.averageFluency, 8);
  assert.equal(progressLine(progress), "3 lines · average fluency 8/10");
});

test("rounds the average to one decimal place", () => {
  const chat = [user("a"), reply("x", 7), user("b"), reply("y", 8), user("c"), reply("z", 8)];
  assert.equal(conversationProgress(chat).averageFluency, 7.7);
});

test("a line with no coach notes yet is counted but not averaged", () => {
  const progress = conversationProgress([user("Bonjour")]);
  assert.equal(progress.learnerLines, 1);
  assert.equal(progress.coachedLines, 0);
  assert.equal(progress.averageFluency, null);
  assert.equal(progressLine(progress), "1 line · waiting for coach notes");
});

test("goal reached is true once any coach note says so", () => {
  const chat = [user("a"), reply("x", 6), user("b"), reply("y", 9, true), user("c"), reply("z", 9)];
  assert.equal(conversationProgress(chat).goalReached, true);
  assert.equal(conversationProgress([user("a"), reply("x", 6)]).goalReached, false);
});

test("the character's opening line without feedback does not count as coached", () => {
  const chat = [reply("Bonjour ! Vous êtes combien ?"), user("Deux"), reply("Par ici.", 5)];
  const progress = conversationProgress(chat);
  assert.equal(progress.learnerLines, 1);
  assert.equal(progress.coachedLines, 1);
  assert.equal(progress.averageFluency, 5);
});
