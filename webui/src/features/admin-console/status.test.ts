// src/features/admin-console/status.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { announcementStatus, countAccounts, formatStamp, modelUsageStatus, seatsStatus, sharedKeyStatus } from "./status";

test("formatStamp prints a UTC calendar date and rejects bad input", () => {
  assert.equal(formatStamp("2026-01-12T23:30:00.000Z"), "12 Jan 2026");
  assert.equal(formatStamp("2026-12-03T00:00:00Z"), "3 Dec 2026");
  assert.equal(formatStamp(null), null);
  assert.equal(formatStamp(""), null);
  assert.equal(formatStamp("not a date"), null);
});

test("announcementStatus says off when nothing is saved", () => {
  const item = announcementStatus(null);
  assert.equal(item.value, "Off");
  assert.equal(item.tone, "off");
});

test("announcementStatus names the publisher and date when one is live", () => {
  const item = announcementStatus({ updatedAt: "2026-02-01T09:00:00Z", updatedBy: "qaadmin" });
  assert.equal(item.value, "Showing to everyone");
  assert.equal(item.detail, "Published 1 Feb 2026 by qaadmin.");
  assert.equal(item.tone, "on");
});

test("sharedKeyStatus flags a missing key as needing attention", () => {
  const item = sharedKeyStatus({ modelName: "", hasApiKey: false, updatedAt: null });
  assert.equal(item.value, "Not set");
  assert.equal(item.tone, "attention");
});

test("sharedKeyStatus shows the model and the update date when a key is saved", () => {
  const item = sharedKeyStatus({ modelName: "gpt-4o-mini", hasApiKey: true, updatedAt: "2026-03-05T10:00:00Z" });
  assert.equal(item.value, "gpt-4o-mini");
  assert.equal(item.detail, "Key saved, updated 5 Mar 2026. Users without their own key use it.");
  assert.equal(item.tone, "on");
});

test("modelUsageStatus explains the billing side of the shared key", () => {
  assert.equal(modelUsageStatus({ modelName: "", hasApiKey: false }).value, "No shared key");
  const item = modelUsageStatus({ modelName: "gpt-4o-mini", hasApiKey: true });
  assert.equal(item.value, "gpt-4o-mini");
  assert.match(item.detail ?? "", /provider behind this key bills/);
});

test("countAccounts counts each known status and ignores unknown ones", () => {
  const counts = countAccounts([
    { status: "active" },
    { status: "active" },
    { status: "pending" },
    { status: "inactive" },
    { status: "locked" },
  ]);
  assert.deepEqual(counts, { active: 2, pending: 1, inactive: 1 });
});

test("countAccounts returns zeros for an empty list", () => {
  assert.deepEqual(countAccounts([]), { active: 0, pending: 0, inactive: 0 });
});

test("seatsStatus links to the pending queue when accounts wait for approval", () => {
  const item = seatsStatus({ active: 163, pending: 1, inactive: 0 });
  assert.equal(item.value, "163 active");
  assert.equal(item.action?.href, "/admin/users?status=pending");
  assert.equal(item.action?.label, "Review 1 account waiting");
  const many = seatsStatus({ active: 5, pending: 3, inactive: 0 });
  assert.equal(many.action?.label, "Review 3 accounts waiting");
});

test("seatsStatus has no action when nothing waits and says so when counts failed", () => {
  assert.equal(seatsStatus({ active: 2, pending: 0, inactive: 1 }).action, undefined);
  const failed = seatsStatus(null);
  assert.equal(failed.value, "Could not load");
  assert.equal(failed.tone, "attention");
});

test("modelUsageStatus adds no second link, the page footer already leads to System Settings", () => {
  assert.equal(modelUsageStatus({ modelName: "", hasApiKey: false }).action, undefined);
  assert.equal(modelUsageStatus({ modelName: "gpt-4o-mini", hasApiKey: true }).action, undefined);
});
