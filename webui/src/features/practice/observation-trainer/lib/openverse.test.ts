// src/features/practice/observation-trainer/lib/openverse.test.ts
import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { UserFacingError } from "@/lib/action-result";
import { fetchOpenverseThumbnail, searchOpenverseImages } from "./openverse";

type FetchFn = typeof globalThis.fetch;
const originalFetch: FetchFn = globalThis.fetch;
let calls: { url: string; init: RequestInit | undefined }[] = [];

function stubFetch(handler: (url: string) => Response | Promise<Response>) {
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    calls.push({ url, init });
    return handler(url);
  }) as FetchFn;
}

beforeEach(() => {
  calls = [];
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

async function expectUserError(promise: Promise<unknown>, message: string | RegExp) {
  await assert.rejects(promise, (error: unknown) => {
    assert.ok(error instanceof UserFacingError, `expected UserFacingError, got ${String(error)}`);
    if (typeof message === "string") assert.equal(error.message, message);
    else assert.match(error.message, message);
    return true;
  });
}

describe("searchOpenverseImages", () => {
  it("maps results to the app shape and formats the licence (happy path)", async () => {
    stubFetch(() =>
      jsonResponse({
        results: [
          {
            id: "abc-1",
            title: "  Harbour at dawn  ",
            creator: "Ada Example",
            license: "by-sa",
            license_version: "2.0",
            thumbnail: "https://api.openverse.org/v1/images/abc-1/thumb/",
            foreign_landing_url: "https://example.com/photo",
            width: 800,
            height: 600,
          },
        ],
      }),
    );
    const [result] = await searchOpenverseImages("harbour");
    assert.deepEqual(result, {
      id: "abc-1",
      title: "Harbour at dawn",
      creator: "Ada Example",
      license: "CC BY SA 2.0",
      thumbnailUrl: "https://api.openverse.org/v1/images/abc-1/thumb/",
      sourceUrl: "https://example.com/photo",
      width: 800,
      height: 600,
    });
  });

  const licenceCases: [string, string | null, string][] = [
    ["cc0", null, "CC0 1.0"],
    ["cc0", "1.0", "CC0 1.0"],
    ["pdm", null, "Public Domain"],
    ["by-nc-nd", "4.0", "CC BY NC ND 4.0"],
    ["by", null, "CC BY"],
  ];
  for (const [license, version, expected] of licenceCases) {
    it(`formats licence ${license} ${version ?? ""} as "${expected}"`, async () => {
      stubFetch(() =>
        jsonResponse({
          results: [
            {
              id: "x",
              license,
              license_version: version,
              thumbnail: "https://api.openverse.org/v1/images/x/thumb",
              foreign_landing_url: "https://example.com/x",
            },
          ],
        }),
      );
      const [result] = await searchOpenverseImages("q");
      assert.equal(result.license, expected);
    });
  }

  it("uses a placeholder title and null creator when they are blank", async () => {
    stubFetch(() =>
      jsonResponse({
        results: [
          {
            id: "n",
            title: "   ",
            creator: "",
            license: "cc0",
            thumbnail: "https://api.openverse.org/v1/images/n/thumb",
            foreign_landing_url: "https://example.com/n",
          },
        ],
      }),
    );
    const [result] = await searchOpenverseImages("q");
    assert.equal(result.title, "Untitled image");
    assert.equal(result.creator, null);
    assert.equal(result.width, null);
  });

  it("drops items without a usable thumbnail or source link (boundary)", async () => {
    stubFetch(() =>
      jsonResponse({
        results: [
          { id: "no-thumb", license: "cc0", foreign_landing_url: "https://example.com/a" },
          { id: "bad-source", license: "cc0", thumbnail: "https://api.openverse.org/t", foreign_landing_url: "not a url" },
          { id: "not-an-object" },
          "garbage",
          {
            id: "ok",
            license: "cc0",
            thumbnail: "https://api.openverse.org/v1/images/ok/thumb",
            foreign_landing_url: "https://example.com/ok",
          },
        ],
      }),
    );
    const results = await searchOpenverseImages("q");
    assert.deepEqual(results.map((item) => item.id), ["ok"]);
  });

  it("returns an empty list when the index has no matches (empty state)", async () => {
    stubFetch(() => jsonResponse({ results: [] }));
    assert.deepEqual(await searchOpenverseImages("nothing-here"), []);
  });

  it("sends the query, page size, and safe-search flag, and a generic User-Agent", async () => {
    stubFetch(() => jsonResponse({ results: [] }));
    await searchOpenverseImages("street market", 5);
    const url = new URL(calls[0].url);
    assert.equal(url.origin + url.pathname, "https://api.openverse.org/v1/images/");
    assert.equal(url.searchParams.get("q"), "street market");
    assert.equal(url.searchParams.get("page_size"), "5");
    assert.equal(url.searchParams.get("mature"), "false");
    const headers = calls[0].init?.headers as Record<string, string>;
    assert.equal(headers["User-Agent"], "TheGrowth-ObservationTrainer/1.0 (educational app)");
  });

  it("explains a rate limit in plain words (error path)", async () => {
    stubFetch(() => new Response("slow down", { status: 429 }));
    await expectUserError(searchOpenverseImages("q"), "The image index is busy. Wait a minute and try again.");
  });

  it("reports the HTTP status for other failures without leaking the body", async () => {
    stubFetch(() => new Response("internal details", { status: 503 }));
    await expectUserError(searchOpenverseImages("q"), "Image index request failed (HTTP 503).");
  });

  it("rejects a response with an unexpected shape", async () => {
    stubFetch(() => jsonResponse({ items: [] }));
    await expectUserError(searchOpenverseImages("q"), "The image index returned an unexpected response.");
  });

  it("turns a network failure into a readable error", async () => {
    stubFetch(() => {
      throw new TypeError("socket hang up");
    });
    await assert.rejects(searchOpenverseImages("q"), (error: unknown) => {
      assert.ok(error instanceof Error && !(error instanceof UserFacingError));
      assert.match(error.message, /^Unable to reach the image index: socket hang up$/);
      return true;
    });
  });
});

describe("fetchOpenverseThumbnail", () => {
  const allowed = "https://api.openverse.org/v1/images/abc-1/thumb/";

  const rejectedLinks: [string, string | RegExp][] = [
    ["not a url", "Invalid image link."],
    ["http://api.openverse.org/v1/images/abc-1/thumb/", "Only images from the image index can be loaded."],
    ["https://evil.example.com/v1/images/abc-1/thumb/", "Only images from the image index can be loaded."],
    ["https://api.openverse.org:8443/v1/images/abc-1/thumb/", "Only images from the image index can be loaded."],
    ["https://user:pw@api.openverse.org/v1/images/abc-1/thumb/", "Only images from the image index can be loaded."],
    ["https://api.openverse.org/v1/images/abc-1/", "Only images from the image index can be loaded."],
    ["https://api.openverse.org/v1/images/../../admin/thumb", "Only images from the image index can be loaded."],
  ];

  for (const [link, message] of rejectedLinks) {
    it(`refuses ${link} before any request is made`, async () => {
      stubFetch(() => new Response("never", { status: 200 }));
      await expectUserError(fetchOpenverseThumbnail(link), message);
      assert.equal(calls.length, 0);
    });
  }

  it("returns a data URL for an allowed JPEG thumbnail (happy path)", async () => {
    stubFetch(() => new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "content-type": "image/jpeg; charset=binary" } }));
    const loaded = await fetchOpenverseThumbnail(allowed);
    assert.equal(loaded.mimeType, "image/jpeg");
    assert.equal(loaded.dataUrl, `data:image/jpeg;base64,${Buffer.from([1, 2, 3]).toString("base64")}`);
    assert.equal(calls[0].init?.redirect, "error");
  });

  const badTypes = ["text/html", "image/gif", "image/svg+xml", ""];
  for (const type of badTypes) {
    it(`refuses content type "${type || "(none)"}"`, async () => {
      stubFetch(() => new Response(new Uint8Array([1]), { status: 200, headers: type ? { "content-type": type } : {} }));
      await expectUserError(fetchOpenverseThumbnail(allowed), "That image type is not supported. Pick another image.");
    });
  }

  it("refuses an image that declares more than 8 MB (boundary)", async () => {
    stubFetch(() => new Response(new Uint8Array([1]), { status: 200, headers: { "content-type": "image/png", "content-length": String(8 * 1024 * 1024 + 1) } }));
    await expectUserError(fetchOpenverseThumbnail(allowed), "That image is too large. Pick another image.");
  });

  it("accepts an image of exactly 8 MB (boundary)", async () => {
    const bytes = new Uint8Array(8 * 1024 * 1024);
    stubFetch(() => new Response(bytes, { status: 200, headers: { "content-type": "image/webp", "content-length": String(bytes.byteLength) } }));
    const loaded = await fetchOpenverseThumbnail(allowed);
    assert.equal(loaded.mimeType, "image/webp");
  });

  it("reports a rate limit from the thumbnail host", async () => {
    stubFetch(() => new Response("", { status: 429 }));
    await expectUserError(fetchOpenverseThumbnail(allowed), "The image index is busy. Wait a minute and try again.");
  });
});
