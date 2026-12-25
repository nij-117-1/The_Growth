import assert from "node:assert/strict";
import { test } from "node:test";
import { cardBody, compileDeck, parseDeck, setCard } from "./persona-deck";

test("headed sections become cards and compile back unchanged", () => {
  const text = "## Role\nYou are a tutor.\n\n## Rules\n- Be kind.";
  const deck = parseDeck(text);
  assert.equal(cardBody(deck, "role"), "You are a tutor.");
  assert.equal(cardBody(deck, "rules"), "- Be kind.");
  assert.equal(compileDeck(deck), text);
});

test("intro, unknown and repeated headings are kept in place", () => {
  const text = "Intro line.\n\n## Card guide\nUse cards.\n\n## rules\n- a\n\n## Rules\n- b";
  const deck = parseDeck(text);
  assert.deepEqual(deck.map((section) => section.id), [null, null, "rules", null]);
  assert.equal(compileDeck(deck), text);
});

test("headings inside code fences do not split a card", () => {
  const text = "## Examples\n```md\n## Role\n```";
  assert.equal(parseDeck(text).length, 1);
  assert.equal(compileDeck(parseDeck(text)), text);
});

test("a new card is placed in deck order and empty cards are left out", () => {
  const deck = setCard(parseDeck("## Never\n- x"), "goal", "Teach.");
  assert.equal(compileDeck(deck), "## Goal\nTeach.\n\n## Never\n- x");
  assert.equal(compileDeck(setCard(deck, "never", "  ")), "## Goal\nTeach.");
});

test("a heading typed into a card does not create another card", () => {
  const deck = parseDeck(compileDeck(setCard([], "role", "A\n## Rules\nB")));
  assert.equal(deck.length, 1);
  assert.equal(cardBody(deck, "role"), "A\n### Rules\nB");
});
