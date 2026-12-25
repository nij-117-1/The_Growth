import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_PINS, isAdminHref, parsePins, togglePin } from "./pins";

test("parsePins drops bad input and duplicates", () => {
  assert.deepEqual(parsePins(null), []);
  assert.deepEqual(parsePins("{oops"), []);
  assert.deepEqual(parsePins('{"a":1}'), []);
  const raw = JSON.stringify([null, 3, { href: "/a" }, { href: "/a", title: "A" }, { href: "/a", title: "B" }]);
  assert.deepEqual(parsePins(raw), [{ href: "/a", title: "A" }]);
});

test("togglePin adds last and removes", () => {
  const one = togglePin([], { href: "/a", title: "A" });
  const two = togglePin(one, { href: "/b", title: "B" });
  assert.deepEqual(two.map((p) => p.href), ["/a", "/b"]);
  assert.deepEqual(togglePin(two, { href: "/a", title: "A" }).map((p) => p.href), ["/b"]);
});

test("a full list takes no more but can still unpin", () => {
  const full = Array.from({ length: MAX_PINS }, (_, i) => ({ href: `/${i}`, title: `${i}` }));
  assert.equal(togglePin(full, { href: "/new", title: "New" }), full);
  assert.equal(togglePin(full, full[0]).length, MAX_PINS - 1);
});

test("isAdminHref", () => {
  assert.ok(isAdminHref("/admin/users"));
  assert.ok(isAdminHref("/agent-builder/traces"));
  assert.ok(!isAdminHref("/administer"));
});
