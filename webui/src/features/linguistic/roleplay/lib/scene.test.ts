import { test } from "node:test";
import assert from "node:assert/strict";
import { characterFrom, chatToMarkdown, freeName, goalFrom, roleKey, roleLabel } from "./scene";
import type { RoleplayUiMessage } from "../types";

test("goalFrom reads the goal sentence and capitalises it", () => {
  const cases: [string, string | null][] = [
    ["You are a barista.\nGoal for the learner: order a coffee", "Order a coffee"],
    ["GOAL FOR THE LEARNER : ask the way", "Ask the way"],
    ["You are a barista. No goal line here.", null],
    ["Goal for the learner:   ", null],
    ["", null],
  ];
  for (const [prompt, expected] of cases) assert.equal(goalFrom(prompt), expected, prompt);
});

test("characterFrom drops the goal line and keeps the character text", () => {
  assert.equal(
    characterFrom("You are my landlord.\nGoal for the learner: ask for the heating to be repaired."),
    "You are my landlord.",
  );
  assert.equal(characterFrom("Goal for the learner: order a coffee\nYou are a barista."), "You are a barista.");
  assert.equal(characterFrom("You are a barista. No goal line here."), "You are a barista. No goal line here.");
  assert.equal(characterFrom("goal for the learner:   "), "");
});

test("roleKey lower-cases and turns spaces into underscores", () => {
  assert.equal(roleKey("Captain Bob"), "captain_bob");
  assert.equal(roleKey("captain_bob"), "captain_bob");
  assert.equal(roleKey("Grumpy Waiter Two"), "grumpy_waiter_two");
});

test("roleLabel turns a key into a readable label", () => {
  const cases: [string, string][] = [
    ["grumpy_waiter", "Grumpy waiter"],
    ["captain__bob", "Captain bob"],
    ["  ", "  "],
  ];
  for (const [name, expected] of cases) assert.equal(roleLabel(name), expected, name);
});

test("freeName adds a counter only when the key is taken", () => {
  assert.equal(freeName("Waiter", []), "Waiter");
  assert.equal(freeName("Waiter", ["other"]), "Waiter");
  assert.equal(freeName("Waiter", ["waiter"]), "Waiter_2");
  assert.equal(freeName("Waiter", ["waiter", "waiter_2"]), "Waiter_3");
  assert.equal(freeName("Captain Bob", ["captain_bob"]), "Captain Bob_2");
});

test("chatToMarkdown exports turns, and quotes the coach notes", () => {
  const messages: RoleplayUiMessage[] = [
    { role: "assistant", content: " Hola, ¿qué desea? " },
    {
      role: "user",
      content: "Quiero un café",
      feedback: {
        linguistic_critique: "Good verb choice.",
        fluency_score: 7,
        suggested_strategies: ["Quisiera un café"],
        is_goal_achieved: false,
      },
    },
  ];
  assert.equal(
    chatToMarkdown("Café", messages),
    [
      "# Café",
      "",
      "**Character:** Hola, ¿qué desea?",
      "",
      "**You:** Quiero un café",
      "",
      "> Coach, fluency 7/10: Good verb choice.\n> - Quisiera un café",
      "",
    ].join("\n"),
  );
});

test("chatToMarkdown of an empty chat is only the title", () => {
  assert.equal(chatToMarkdown("Empty", []), "# Empty\n");
});
