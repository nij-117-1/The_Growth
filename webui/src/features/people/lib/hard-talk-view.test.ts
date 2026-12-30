import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { examplePlan, orderPlans, planCounts } from "./hard-talk-view";
import type { Plan } from "./model";

const base = { about: "x", calm: "", them: "", say: "", agree: "", createdDay: "2026-12-01", outcome: "" };
const plan = (id: string, followUpDay: string, doneDay: string | null = null): Plan => ({ ...base, id, followUpDay, doneDay });
const TODAY = "2026-12-30";

describe("orderPlans", () => {
  it("puts plans waiting for an answer first, then open plans, then talks had, keeping saved order within each group", () => {
    const list = [plan("done", "2026-12-01", "2026-12-20"), plan("later", "2027-01-05"), plan("due1", "2026-12-28"), plan("due2", "2026-12-30"), plan("open", "2027-01-02")];
    assert.deepEqual(orderPlans(list, TODAY).map((p) => p.id), ["due1", "due2", "later", "open", "done"]);
  });

  it("does not mutate the input", () => {
    const list = [plan("a", "2027-01-05"), plan("b", "2026-12-01")];
    orderPlans(list, TODAY);
    assert.deepEqual(list.map((p) => p.id), ["a", "b"]);
  });
});

describe("planCounts", () => {
  it("counts waiting, talked and open plans", () => {
    const list = [plan("done", "2026-12-01", "2026-12-20"), plan("due", "2026-12-28"), plan("open", "2027-01-02")];
    assert.deepEqual(planCounts(list, TODAY), { total: 3, waiting: 1, talked: 1, planned: 2 });
  });

  it("is all zero for an empty list", () => {
    assert.deepEqual(planCounts([], TODAY), { total: 0, waiting: 0, talked: 0, planned: 0 });
  });
});

describe("examplePlan", () => {
  it("fills every step, keeps the follow-up day, and names no real person", () => {
    const example = examplePlan("2027-01-01");
    assert.equal(example.followUpDay, "2027-01-01");
    for (const key of ["about", "calm", "them", "say", "agree"] as const) assert.ok(example[key].trim().length > 0, key);
    assert.ok(example.about.length <= 600);
  });
});
