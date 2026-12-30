import { test } from "node:test";
import assert from "node:assert/strict";
import { recordBlockedReason } from "./record-hint";

const ready = { transcriptionReady: true, syncing: false, recordingElsewhere: false };

test("Record is available when transcription is ready and nothing blocks it", () => {
  assert.equal(recordBlockedReason(ready), null);
});

test("transcription not set up is the first reason shown", () => {
  assert.match(recordBlockedReason({ ...ready, transcriptionReady: false, syncing: true }) ?? "", /AI Settings/);
});

test("another session recording is named", () => {
  assert.match(recordBlockedReason({ ...ready, recordingElsewhere: true }) ?? "", /Stop it first/);
});

test("loading sessions is named while the list syncs", () => {
  assert.match(recordBlockedReason({ ...ready, syncing: true }) ?? "", /Loading your sessions/);
});
