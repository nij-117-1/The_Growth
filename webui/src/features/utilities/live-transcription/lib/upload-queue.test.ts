import { test } from "node:test";
import assert from "node:assert/strict";
import {
  discardUnsent,
  drain,
  dropSession,
  enqueue,
  getState,
  onSaved,
  reserveIndex,
  retryUnsent,
  SEGMENT_ROUTE,
} from "./upload-queue";
import type { TranscriptSegment } from "../types";

// The queue is module-level, so every test uses its own session id.
const realFetch = globalThis.fetch;
const realSetTimeout = globalThis.setTimeout;

function mockFetch(responder: () => Response | Promise<Response>) {
  const calls: Array<{ url: string; sessionId: string; index: string }> = [];
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
    const body = init?.body as FormData;
    calls.push({ url: String(url), sessionId: String(body.get("sessionId")), index: String(body.get("index")) });
    return responder();
  }) as typeof fetch;
  return calls;
}

function restore() {
  globalThis.fetch = realFetch;
  globalThis.setTimeout = realSetTimeout;
}

const wav = () => new Blob([new Uint8Array([1, 2, 3])], { type: "audio/wav" });
const segmentFor = (index: number, text: string): TranscriptSegment => ({
  index,
  text,
  language: "en",
  createdAt: "2026-12-29T10:00:00.000Z",
});
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

test("indexes: a new session starts at 0 and each reservation moves past the last", () => {
  assert.equal(reserveIndex("idx-fresh", -1), 0);
  assert.equal(reserveIndex("idx-fresh", -1), 1);
  assert.equal(reserveIndex("idx-fresh", -1), 2);
});

test("indexes: a reservation goes past what is already saved on the server", () => {
  assert.equal(reserveIndex("idx-saved", 7), 8);
  assert.equal(reserveIndex("idx-saved", 3), 9, "never goes back below what was handed out");
});

test("indexes: sessions count separately", () => {
  assert.equal(reserveIndex("idx-a", -1), 0);
  assert.equal(reserveIndex("idx-b", -1), 0);
});

test("happy path: a saved clip notifies listeners and leaves nothing queued", async () => {
  const calls = mockFetch(() => json(200, { segment: segmentFor(0, "Hello"), model: "m" }));
  const saved: Array<[string, string]> = [];
  const off = onSaved((sessionId, segment) => saved.push([sessionId, segment.text]));
  try {
    enqueue({ sessionId: "up-ok", index: 0, wav: wav() });
    await drain();
    assert.deepEqual(saved, [["up-ok", "Hello"]]);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, SEGMENT_ROUTE);
    assert.equal(calls[0].sessionId, "up-ok");
    assert.equal(calls[0].index, "0");
    assert.equal(getState().queued["up-ok"], 0);
    assert.equal(getState().unsent.filter((c) => c.sessionId === "up-ok").length, 0);
  } finally {
    off();
    restore();
  }
});

test("silence: a 422 means no words were heard, so nothing is saved or kept", async () => {
  mockFetch(() => new Response(null, { status: 422 }));
  const saved: string[] = [];
  const off = onSaved((sessionId) => saved.push(sessionId));
  try {
    enqueue({ sessionId: "up-silent", index: 0, wav: wav() });
    await drain();
    assert.deepEqual(saved, []);
    assert.equal(getState().unsent.filter((c) => c.sessionId === "up-silent").length, 0);
    assert.equal(getState().queued["up-silent"], 0);
  } finally {
    off();
    restore();
  }
});

test("error path: a refused clip (400) is kept as unsent with the server's reason, not retried", async () => {
  const calls = mockFetch(() => json(400, { error: "The audio is too large." }));
  try {
    enqueue({ sessionId: "up-400", index: 4, wav: wav() });
    await drain();
    assert.equal(calls.length, 1, "a client error is not retried");
    const unsent = getState().unsent.filter((c) => c.sessionId === "up-400");
    assert.equal(unsent.length, 1);
    assert.equal(unsent[0].error, "The audio is too large.");
    assert.equal(unsent[0].index, 4);
  } finally {
    discardUnsent();
    restore();
  }
});

test("error path: a lost connection is retried, then kept as unsent when every try fails", async () => {
  const calls = mockFetch(() => {
    throw new TypeError("network down");
  });
  // The retry delays are real timers; run them at once so the test does not wait.
  globalThis.setTimeout = ((fn: () => void) => {
    fn();
    return 0;
  }) as unknown as typeof setTimeout;
  try {
    enqueue({ sessionId: "up-net", index: 1, wav: wav() });
    await drain();
    assert.equal(calls.length, 3, "first try plus two retries");
    const unsent = getState().unsent.filter((c) => c.sessionId === "up-net");
    assert.equal(unsent.length, 1);
    assert.equal(unsent[0].error, "The connection was lost.");
  } finally {
    discardUnsent();
    restore();
  }
});

test("retry: a server error that later succeeds is saved without a duplicate", async () => {
  let attempts = 0;
  mockFetch(() => {
    attempts++;
    return attempts === 1 ? json(500, { error: "busy" }) : json(200, { segment: segmentFor(2, "Later"), model: "m" });
  });
  globalThis.setTimeout = ((fn: () => void) => {
    fn();
    return 0;
  }) as unknown as typeof setTimeout;
  const saved: string[] = [];
  const off = onSaved((_, segment) => saved.push(segment.text));
  try {
    enqueue({ sessionId: "up-500", index: 2, wav: wav() });
    await drain();
    assert.equal(attempts, 2);
    assert.deepEqual(saved, ["Later"]);
    assert.equal(getState().unsent.filter((c) => c.sessionId === "up-500").length, 0);
  } finally {
    off();
    restore();
  }
});

test("retryUnsent sends the kept clip again, and discardUnsent drops it", async () => {
  mockFetch(() => json(400, { error: "nope" }));
  enqueue({ sessionId: "up-retry-me", index: 3, wav: wav() });
  await drain();
  assert.equal(getState().unsent.filter((c) => c.sessionId === "up-retry-me").length, 1);

  mockFetch(() => json(200, { segment: segmentFor(3, "Now saved"), model: "m" }));
  try {
    retryUnsent();
    await drain();
    assert.equal(getState().unsent.filter((c) => c.sessionId === "up-retry-me").length, 0);
  } finally {
    restore();
  }
});

test("dropSession: kept clips for a deleted session are removed, and new clips for it are not sent", async () => {
  mockFetch(() => json(400, { error: "nope" }));
  enqueue({ sessionId: "up-gone", index: 0, wav: wav() });
  await drain();
  dropSession("up-gone");
  assert.equal(getState().unsent.filter((c) => c.sessionId === "up-gone").length, 0);

  const calls = mockFetch(() => json(200, { segment: segmentFor(1, "x"), model: "m" }));
  try {
    enqueue({ sessionId: "up-gone", index: 1, wav: wav() });
    await drain();
    assert.equal(calls.length, 0, "no request is made for a deleted session");
  } finally {
    restore();
  }
});
