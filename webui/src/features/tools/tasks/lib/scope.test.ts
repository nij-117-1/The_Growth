// src/features/tools/tasks/lib/scope.test.ts
/** Tests for reading the open list from the URL. Owner data is never read here, only ids. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { isSameScope, scopeFromParams, scopeHref, scopeQuery } from "./scope";

const projects = [{ id: "p1" }, { id: "p2" }];
const labels = [{ id: "l1" }];

function params(entries: Record<string, string>) {
  const map = new URLSearchParams(entries);
  return { get: (name: string) => map.get(name) };
}

test("empty URL opens the Inbox", () => {
  assert.deepEqual(scopeFromParams(params({}), projects, labels), {
    view: "inbox",
    projectId: null,
    labelId: null,
  });
});

test("a known view is read, an unknown view falls back to the Inbox", () => {
  const cases: [string, string][] = [
    ["today", "today"],
    ["upcoming", "upcoming"],
    ["completed", "completed"],
    ["bogus", "inbox"],
    ["", "inbox"],
  ];
  for (const [view, expected] of cases) {
    assert.equal(scopeFromParams(params({ view }), projects, labels).view, expected, view);
  }
});

test("a known project or label wins over the view", () => {
  assert.deepEqual(scopeFromParams(params({ view: "today", project: "p2" }), projects, labels), {
    view: "inbox",
    projectId: "p2",
    labelId: null,
  });
  assert.deepEqual(scopeFromParams(params({ label: "l1" }), projects, labels), {
    view: "inbox",
    projectId: null,
    labelId: "l1",
  });
});

test("an unknown project or label id is ignored, not trusted", () => {
  const scope = scopeFromParams(params({ project: "someone-elses", view: "today" }), projects, labels);
  assert.deepEqual(scope, { view: "today", projectId: null, labelId: null });
  const label = scopeFromParams(params({ label: "missing" }), projects, labels);
  assert.deepEqual(label, { view: "inbox", projectId: null, labelId: null });
});

test("scopeQuery and scopeHref round trip through scopeFromParams", () => {
  const scopes = [
    { view: "upcoming" as const, projectId: null, labelId: null },
    { view: "inbox" as const, projectId: "p1", labelId: null },
    { view: "inbox" as const, projectId: null, labelId: "l1" },
  ];
  for (const scope of scopes) {
    const back = scopeFromParams(new URLSearchParams(scopeQuery(scope)), projects, labels);
    assert.deepEqual(back, scope);
    assert.equal(scopeHref(scope), `/tasks?${scopeQuery(scope)}`);
  }
});

test("isSameScope compares all three fields", () => {
  const a = { view: "inbox" as const, projectId: "p1", labelId: null };
  assert.equal(isSameScope(a, { ...a }), true);
  assert.equal(isSameScope(a, { ...a, projectId: null }), false);
  assert.equal(isSameScope(a, { ...a, view: "today" }), false);
});
