// src/features/learning/arxiv/lib/arxiv-client.test.ts
/** Run with: node /tmp/opencode/run-test.cjs src/features/learning/arxiv/lib/arxiv-client.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { getPaperText, searchPapers } from "./arxiv-client";

type Reply = { status: number; body: string };

/** Replaces fetch for one test. Records each requested URL and restores fetch afterwards. */
async function withFakeFetch(reply: Reply | ((url: string) => Reply), run: (urls: string[]) => Promise<void>): Promise<void> {
  const original = globalThis.fetch;
  const urls: string[] = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    urls.push(url);
    const r = typeof reply === "function" ? reply(url) : reply;
    return new Response(r.body, { status: r.status });
  }) as typeof fetch;
  try {
    await run(urls);
  } finally {
    globalThis.fetch = original;
  }
}

// Long enough to pass the 500-character minimum after conversion.
const PAPER_HTML = `<html><body><article><h1>Sample Paper</h1><p>${"We describe a method for sorting lists quickly. ".repeat(20)}</p><h2>Results</h2><p>${"The method beats the baseline on every test. ".repeat(20)}</p></article></body></html>`;

// Runs first on purpose: arXiv calls are spaced 3 seconds apart, and only the first call in a file is not delayed.
test("searchPapers: a non-200 reply from arXiv becomes a readable error", async () => {
  await withFakeFetch({ status: 500, body: "" }, async (urls) => {
    await assert.rejects(searchPapers("all:sorting", "relevance", 5), /arXiv search failed \(HTTP 500\)/);
    assert.equal(urls.length, 1);
    assert.ok(urls[0].startsWith("https://export.arxiv.org/api/query?"));
  });
});

test("getPaperText: fetches the HTML version, converts it, and caches it on disk", async () => {
  await withFakeFetch({ status: 200, body: PAPER_HTML }, async (urls) => {
    const first = await getPaperText("2101.00001");
    assert.ok(first?.includes("## Results"));
    assert.ok(first?.includes("We describe a method for sorting lists quickly."));
    assert.equal(urls.length, 1);
    assert.equal(urls[0], "https://arxiv.org/html/2101.00001");
  });

  // Second read: the network must not be used at all.
  await withFakeFetch({ status: 500, body: "should not be read" }, async (urls) => {
    const again = await getPaperText("2101.00001");
    assert.ok(again?.includes("## Results"));
    assert.equal(urls.length, 0);
  });
});

test("getPaperText: an old-style id with a slash is requested as a path, not cached under a slash", async () => {
  await withFakeFetch({ status: 200, body: PAPER_HTML }, async (urls) => {
    assert.ok(await getPaperText("hep-th/9901001"));
    assert.equal(urls[0], "https://arxiv.org/html/hep-th/9901001");
  });
  await withFakeFetch({ status: 500, body: "" }, async (urls) => {
    assert.ok(await getPaperText("hep-th/9901001"));
    assert.equal(urls.length, 0);
  });
});

test("getPaperText: a paper with no HTML version (404) gives null, not an error", async () => {
  await withFakeFetch({ status: 404, body: "not found" }, async () => {
    assert.equal(await getPaperText("2102.00002"), null);
  });
});

test("getPaperText: a server error or rate limit is thrown, so it is not confused with a missing HTML version", async () => {
  for (const status of [429, 500, 503]) {
    await withFakeFetch({ status, body: "" }, async () => {
      await assert.rejects(getPaperText(`2103.0000${status % 10}`), new RegExp(`HTTP ${status}`));
    });
  }
});

test("getPaperText: a page with too little text gives null and is not cached", async () => {
  await withFakeFetch({ status: 200, body: "<html><body><p>Short.</p></body></html>" }, async () => {
    assert.equal(await getPaperText("2104.00004"), null);
  });
  // Not cached, so a later good response is used.
  await withFakeFetch({ status: 200, body: PAPER_HTML }, async () => {
    assert.ok(await getPaperText("2104.00004"));
  });
});

test("getPaperText: a network failure is reported as an arXiv error", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new TypeError("fetch failed");
  }) as typeof fetch;
  try {
    await assert.rejects(getPaperText("2105.00005"), /Unable to reach arXiv \(network error\)/);
  } finally {
    globalThis.fetch = original;
  }
});
