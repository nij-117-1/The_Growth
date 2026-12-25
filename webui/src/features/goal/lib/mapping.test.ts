/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/goal/lib/mapping.test.ts')" */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldFromGoal, GOAL_MINUTES, hoursFromMinutes, minutesFromHours, nearestGoalMinutes, sameGoal } from "./mapping";

test("minutes survive the round trip through weekly hours", () => {
  for (const minutes of GOAL_MINUTES) assert.equal(minutesFromHours(hoursFromMinutes(minutes)), minutes);
  assert.equal(minutesFromHours(null), null);
  assert.equal(minutesFromHours(0), null);
});

test("the form picks the nearest offered time", () => {
  assert.equal(nearestGoalMinutes(null), 20);
  assert.equal(nearestGoalMinutes(45), 30);
  assert.equal(nearestGoalMinutes(120), 60);
});

test("goals match despite case, spacing and a final full stop", () => {
  assert.ok(sameGoal(" Become a  chef.", "become a chef"));
  assert.ok(!sameGoal("Become a chef", "Become a baker"));
});

test("the field name comes from the goal", () => {
  assert.equal(fieldFromGoal("Become a heart surgeon."), "Heart surgeon");
  assert.equal(fieldFromGoal("I want to be an engineer"), "Engineer");
  assert.equal(fieldFromGoal("Run 800 m at national level"), "Run 800 m at national level");
  assert.equal(fieldFromGoal("x".repeat(200)).length, 80);
});
