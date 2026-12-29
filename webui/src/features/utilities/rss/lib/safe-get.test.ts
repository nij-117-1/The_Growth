/**
 * Tests for the feed download guard. Only public http(s) addresses may be fetched: private, local,
 * loopback and special addresses are refused, and bad URLs fail before any network call. The test
 * runner blocks the network, so these checks never reach a real host. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/utilities/rss/lib/safe-get.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { FeedError, isBlockedAddress, safeGet } from "./safe-get";

test("public IPv4 addresses are allowed", () => {
  for (const ip of ["8.8.8.8", "1.1.1.1", "93.184.216.34"]) assert.equal(isBlockedAddress(ip), false, ip);
});

test("private, loopback, link-local, and reserved IPv4 addresses are blocked", () => {
  const blocked = [
    "0.0.0.0",
    "10.1.2.3",
    "100.64.0.1",
    "127.0.0.1",
    "169.254.169.254",
    "172.16.0.5",
    "172.31.255.255",
    "192.168.1.1",
    "198.18.0.1",
    "224.0.0.1",
  ];
  for (const ip of blocked) assert.equal(isBlockedAddress(ip), true, ip);
});

test("the edges of the private ranges are handled exactly", () => {
  assert.equal(isBlockedAddress("172.15.255.255"), false);
  assert.equal(isBlockedAddress("172.32.0.0"), false);
  assert.equal(isBlockedAddress("11.0.0.0"), false);
});

test("IPv6 loopback, unspecified, link-local and mapped private addresses are blocked", () => {
  const blocked = ["::1", "::", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1"];
  for (const ip of blocked) assert.equal(isBlockedAddress(ip), true, ip);
});

test("a public IPv6 address is allowed", () => {
  assert.equal(isBlockedAddress("2606:4700:4700::1111"), false);
});

test("a value that is not an IP address is treated as blocked", () => {
  assert.equal(isBlockedAddress("not-an-ip"), true);
});

test("non-http schemes are refused before any request", async () => {
  for (const url of ["file:///etc/passwd", "ftp://example.com/feed", "javascript:alert(1)"]) {
    await assert.rejects(safeGet(url), FeedError, url);
  }
});

test("URLs with a user name or password are refused", async () => {
  await assert.rejects(safeGet("https://user:secret@news.example.com/feed"), /user name or password/);
});

test("localhost and internal host names are refused", async () => {
  const hosts = ["http://localhost/feed", "http://LOCALHOST./feed", "http://nas.local/feed", "http://db.internal/feed"];
  for (const url of hosts) {
    await assert.rejects(safeGet(url), /local or private networks/, url);
  }
});

test("private IP literals are refused, including IPv6 in brackets", async () => {
  await assert.rejects(safeGet("http://127.0.0.1:8080/feed"), /local or private networks/);
  await assert.rejects(safeGet("http://169.254.169.254/latest"), /local or private networks/);
  await assert.rejects(safeGet("http://[::1]/feed"), /local or private networks/);
});

test("an address that is not a valid URL gives a user-readable error instead of fetching", async () => {
  await assert.rejects(safeGet("not a url"), (error: unknown) => error instanceof FeedError && /Could not reach/.test(error.message));
});
