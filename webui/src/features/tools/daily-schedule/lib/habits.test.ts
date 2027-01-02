import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanLink, doneKeys, linkLabel, missedTwice, normalizeHabitData } from "./habits";

test("a link may be a page in this app or an http(s) address, and anything else is dropped", () => {
  assert.equal(cleanLink(" /tasks/promises "), "/tasks/promises");
  assert.equal(cleanLink("https://example.com/a"), "https://example.com/a");
  assert.equal(cleanLink("http://example.com"), "http://example.com");
  assert.equal(cleanLink("javascript:alert(1)"), null);
  assert.equal(cleanLink("//evil.example"), null);
  assert.equal(cleanLink("/has space"), null);
  assert.equal(cleanLink("ftp://example.com"), null);
  assert.equal(cleanLink("not a link"), null);
  assert.equal(cleanLink(""), null);
  assert.equal(cleanLink(`https://example.com/${"x".repeat(300)}`), null);
  assert.equal(linkLabel("/tasks/promises"), "the page in this app");
  assert.equal(linkLabel("https://example.com/a"), "example.com");
});

test("a stored link is kept when valid and dropped when not", () => {
  const [ok] = normalizeHabitData({ habits: [{ ...habit, link: "/tasks/promises" }] }).habits;
  const [bad] = normalizeHabitData({ habits: [{ ...habit, link: "javascript:alert(1)" }] }).habits;
  assert.equal(ok.link, "/tasks/promises");
  assert.equal("link" in bad, false);
});

const habit = { id: "a", name: "Read", createdAt: "2026-03-01T12:00:00Z", frequency: "daily", weekdays: [], timesPerWeek: 3, target: null, unit: "", color: "blue", time: null };

test("cue, tiny version and reason are kept, and left out when empty", () => {
  const [kept] = normalizeHabitData({ habits: [{ ...habit, cue: " breakfast ", tiny: "", why: 3 }] }).habits;
  assert.equal(kept.cue, "breakfast");
  assert.equal("tiny" in kept, false);
  assert.equal("why" in kept, false);
});

test("done keys and two misses", () => {
  const data = normalizeHabitData({ habits: [habit], completions: { "2026-03-05": ["a"] } });
  assert.deepEqual([...doneKeys(data)], ["a:2026-03-05"]);
  assert.equal(missedTwice(data, data.habits[0], "2026-03-08"), true);
  assert.equal(missedTwice(data, data.habits[0], "2026-03-07"), false);
  assert.equal(missedTwice(data, data.habits[0], "2026-03-02"), false);
});
