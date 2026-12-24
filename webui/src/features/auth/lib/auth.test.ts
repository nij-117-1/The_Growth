/**
 * Sign-in rules, redirect safety and the attempt limiter. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/auth/lib/auth.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { hasAdminRole, normalizeRoles, passwordError, safeNextPath, usernameError } from "./policy";
import { createLimiter } from "./throttle";

test("safeNextPath rejects off-site and auth-page targets", () => {
  for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", "/login?x=1", "/", "", "/a\nb"]) {
    assert.equal(safeNextPath(bad), "/dashboard", bad);
  }
  assert.equal(safeNextPath("/admin/users?status=pending"), "/admin/users?status=pending");
});

test("password, username and role rules", () => {
  assert.equal(passwordError("Str0ng!pass"), null);
  assert.match(passwordError("short") ?? "", /at least 8/);
  assert.match(passwordError(`Aa1!${"x".repeat(80)}`) ?? "", /too long/);
  assert.equal(usernameError("priya.r-2"), null);
  assert.notEqual(usernameError("../x"), null);
  assert.deepEqual(normalizeRoles([" Admin", "admin", "", "QA"]), ["admin", "QA"]);
  assert.equal(normalizeRoles(["a b"]), null);
  assert.ok(hasAdminRole(["ADMIN"]));
});

test("limiter blocks after max attempts and recovers", () => {
  const limiter = createLimiter(3, 1000);
  assert.equal(limiter.hit("k", 0), 2);
  assert.equal(limiter.hit("k", 10), 1);
  assert.equal(limiter.retryAfter("k", 20), 0);
  assert.equal(limiter.hit("k", 500), 0);
  assert.equal(limiter.retryAfter("k", 600), 1);
  assert.equal(limiter.retryAfter("k", 1500), 0);
});
