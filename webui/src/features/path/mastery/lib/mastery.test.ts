import test from "node:test";
import assert from "node:assert/strict";
import type { Miss, Topic } from "../types";
import { applyVerdict, examLevel, findQuote, isDue, normalizeDoc, pickTopic, sourcesText } from "./mastery";

const topic = (id: string, over: Partial<Topic> = {}): Topic => ({ id, title: id, level: 0, pendingDay: null, lastPassed: null, lastExamined: null, ...over });

test("a level needs passes on two different days", () => {
  const first = applyVerdict(topic("a"), "pass", false, "2026-01-01").topic;
  assert.equal(first.level, 0);
  assert.equal(applyVerdict(first, "pass", false, "2026-01-01").topic.level, 0);
  const second = applyVerdict(first, "pass", false, "2026-01-02").topic;
  assert.equal(second.level, 1);
  assert.equal(second.pendingDay, null);
});

test("fail clears a waiting pass, a failed recheck drops a level, partial changes nothing", () => {
  const held = topic("a", { level: 2, pendingDay: "2026-01-01", lastPassed: "2026-01-01" });
  assert.equal(applyVerdict(held, "fail", false, "2026-01-02").topic.pendingDay, null);
  assert.equal(applyVerdict(held, "fail", false, "2026-01-02").topic.level, 2);
  assert.equal(applyVerdict(held, "fail", true, "2026-02-01").topic.level, 1);
  assert.equal(applyVerdict(held, "partial", false, "2026-01-02").topic.pendingDay, "2026-01-01");
});

test("earned levels come due, and a due topic is rechecked", () => {
  const earned = topic("a", { level: 1, lastPassed: "2026-01-01" });
  assert.equal(isDue(earned, "2026-01-07"), false);
  assert.deepEqual(examLevel(earned, "2026-01-07"), { level: 2, recheck: false });
  assert.deepEqual(examLevel(earned, "2026-01-08"), { level: 1, recheck: true });
  assert.deepEqual(examLevel(topic("b", { level: 5, lastPassed: "2026-01-01" }), "2026-01-02"), { level: 5, recheck: true });
});

test("confident mistakes come first and today's topics wait", () => {
  const miss = (topicId: string, sure: boolean): Miss => ({ id: topicId, topicId, wrong: "w", right: "r", sure, day: "2026-01-01", fixedDay: null });
  const topics = [topic("a"), topic("b", { level: 3 }), topic("c")];
  assert.equal(pickTopic(topics, [miss("a", false), miss("b", true)], "2026-01-02")?.id, "b");
  assert.equal(pickTopic([topic("a", { lastExamined: "2026-01-02" }), topic("c", { level: 2 })], [], "2026-01-02")?.id, "c");
  assert.equal(pickTopic([], [], "2026-01-02"), null);
});

test("a quote counts only when it is in a source", () => {
  const sources = [{ id: "1", title: "Book", text: "Water boils at 100 degrees\nCelsius at sea level." }];
  assert.equal(findQuote(sources, "water boils at 100 degrees Celsius")?.title, "Book");
  assert.equal(findQuote(sources, "Water boils at 90 degrees Celsius"), null);
  assert.equal(findQuote(sources, "Water boils"), null);
});

test("related sources come first and damaged data is safe", () => {
  const sources = [{ id: "1", title: "Other", text: "bananas" }, { id: "2", title: "Heart", text: "valves" }];
  assert.ok(sourcesText(sources, "heart valves").startsWith("### Heart"));
  assert.deepEqual(normalizeDoc("bad"), { activeId: "", fields: [] });
});
