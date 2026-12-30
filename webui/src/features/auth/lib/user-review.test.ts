/**
 * Waiting-first ordering and paging for the admin user list. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/auth/lib/user-review.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { firstPage, orderForReview, USERS_PAGE_SIZE } from "./user-review";

type U = { name: string; status: string };

test("orderForReview puts pending accounts first and keeps the stored order within each group", () => {
  const users: U[] = [
    { name: "a", status: "active" },
    { name: "b", status: "pending" },
    { name: "c", status: "inactive" },
    { name: "d", status: "pending" },
    { name: "e", status: "active" },
  ];
  assert.deepEqual(orderForReview(users).map((u) => u.name), ["b", "d", "a", "c", "e"]);
});

test("orderForReview does not change the input array", () => {
  const users: U[] = [{ name: "a", status: "active" }, { name: "b", status: "pending" }];
  orderForReview(users);
  assert.deepEqual(users.map((u) => u.name), ["a", "b"]);
});

test("orderForReview handles an empty list", () => {
  assert.deepEqual(orderForReview([]), []);
});

test("firstPage returns the first items and counts what is left", () => {
  const items = [1, 2, 3, 4, 5];
  assert.deepEqual(firstPage(items, 2), { items: [1, 2], remaining: 3 });
});

test("firstPage with more shown than exist returns everything and nothing remaining", () => {
  assert.deepEqual(firstPage([1, 2], 25), { items: [1, 2], remaining: 0 });
});

test("firstPage treats a negative or zero count as an empty page", () => {
  assert.deepEqual(firstPage([1, 2], -4), { items: [], remaining: 2 });
  assert.deepEqual(firstPage([1, 2], 0), { items: [], remaining: 2 });
});

test("the page size is 25, and one more page reveals the next 25", () => {
  const items = Array.from({ length: 60 }, (_, i) => i);
  const once = firstPage(items, USERS_PAGE_SIZE);
  assert.equal(once.items.length, 25);
  assert.equal(once.remaining, 35);
  const twice = firstPage(items, USERS_PAGE_SIZE * 2);
  assert.equal(twice.items.length, 50);
  assert.equal(twice.remaining, 10);
});
