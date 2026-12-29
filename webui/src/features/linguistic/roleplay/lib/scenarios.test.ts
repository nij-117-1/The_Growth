import { test } from "node:test";
import assert from "node:assert/strict";
import { RANDOM_SCENARIOS, pickRandomScenario, placeScene, type ScenarioPreset } from "./scenarios";

const three: ScenarioPreset[] = [
  { title: "A", systemPrompt: "a" },
  { title: "B", systemPrompt: "b" },
  { title: "C", systemPrompt: "c" },
];

test("every built-in scenario has a title and a goal line for the learner", () => {
  assert.ok(RANDOM_SCENARIOS.length > 1);
  for (const scenario of RANDOM_SCENARIOS) {
    assert.ok(scenario.title.trim().length > 0);
    assert.match(scenario.systemPrompt, /Goal for the learner: \S/, scenario.title);
    assert.match(scenario.systemPrompt, /Reply only in the target language/, scenario.title);
  }
});

test("pickRandomScenario avoids the current scenario when there is a choice", () => {
  const cases: [number, string][] = [
    [0, "B"],
    [0.5, "C"],
    [0.99, "C"],
  ];
  for (const [roll, expected] of cases) {
    assert.equal(pickRandomScenario("A", () => roll, three).title, expected, `roll ${roll}`);
  }
});

test("pickRandomScenario returns any scenario when only one is available", () => {
  const onlyOne = [three[0]];
  assert.equal(pickRandomScenario("A", () => 0.3, onlyOne), onlyOne[0]);
});

test("pickRandomScenario does not fail on an out-of-range roll", () => {
  assert.equal(pickRandomScenario(undefined, () => 1, three).title, "C");
  assert.equal(pickRandomScenario(undefined, () => 0, three).title, "A");
});

test("placeScene builds a scene from a daily-life place and returns undefined for unknown ids", () => {
  const scene = placeScene("cafe");
  assert.ok(scene);
  assert.equal(scene.title, "Café and restaurant");
  assert.match(scene.systemPrompt, /Goal for the learner: order, ask about food and pay\./);
  assert.equal(placeScene("no-such-place"), undefined);
  assert.equal(placeScene(""), undefined);
});
