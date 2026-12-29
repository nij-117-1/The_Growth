import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFindDrill } from "./drill";
import {
  hideInPixels,
  hideWhitespace,
  hideZeroWidth,
  imageCapacityBytes,
  revealAnyText,
  revealFromPixels,
  revealWhitespace,
  revealZeroWidth,
  visualiseHidden,
} from "./stego";

const enc = (text: string) => new TextEncoder().encode(text);

test("zero-width hides a secret that is invisible in the text", () => {
  const stego = hideZeroWidth("Delivery is at noon.", "MEET");
  assert.equal(stego.replace(/[\u200B\u200C\u2060]/g, ""), "Delivery is at noon.");
  assert.equal(revealZeroWidth(stego), "MEET");
});

test("zero-width keeps unicode secrets intact", () => {
  assert.equal(revealZeroWidth(hideZeroWidth("Hi there", "café ✓")), "café ✓");
});

test("zero-width returns null when there is no payload", () => {
  assert.equal(revealZeroWidth("Nothing to see here."), null);
});

test("zero-width refuses a cover that already contains the marker", () => {
  assert.throws(() => hideZeroWidth("a\u2060b", "x"));
});

test("whitespace hides a secret in trailing spaces and tabs", () => {
  const cover = ["Line one", "Line two", "Line three", "Line four", "Line five", "Line six", "Line seven", "Line eight", "Line nine", "Line ten", "Line eleven", "Line twelve"].join("\n");
  const stego = hideWhitespace(cover, "GO");
  assert.equal(revealWhitespace(stego), "GO");
  assert.equal(stego.split("\n").length, 12);
});

test("whitespace keeps the visible text unchanged", () => {
  const cover = Array.from({ length: 12 }, (_, i) => `Line ${i + 1}`).join("\n");
  const stego = hideWhitespace(cover, "OK");
  assert.equal(stego.replace(/[ \t]+$/gm, ""), cover);
});

test("whitespace refuses a cover with too few lines", () => {
  assert.throws(() => hideWhitespace("one\ntwo", "HELLO"));
});

test("a single stray trailing space does not decode to a secret", () => {
  assert.equal(revealWhitespace("Just one line. "), null);
  assert.equal(revealWhitespace("a \nb\nc"), null);
});

test("revealAnyText finds either method", () => {
  const cover = Array.from({ length: 12 }, (_, i) => `Note ${i + 1}`).join("\n");
  assert.deepEqual(revealAnyText(hideZeroWidth("Hello", "BLUE")), { method: "zero-width", secret: "BLUE" });
  assert.deepEqual(revealAnyText(hideWhitespace(cover, "NO")), { method: "whitespace", secret: "NO" });
  assert.equal(revealAnyText("Plain message."), null);
});

test("visualiseHidden makes invisible characters visible", () => {
  const shown = visualiseHidden("Hi \t\nbye");
  assert.equal(shown, "Hi·→\nbye");
  assert.ok(visualiseHidden(hideZeroWidth("Hi", "A")).includes("|"));
});

test("picture round-trip keeps the secret", () => {
  const width = 16;
  const height = 16;
  const pixels = new Uint8ClampedArray(width * height * 4).map((_, i) => (i % 4 === 3 ? 255 : (i * 7) % 256));
  const secret = enc("Meet at the blue door");
  const stego = hideInPixels(pixels, secret);
  assert.deepEqual(Array.from(revealFromPixels(stego) ?? []), Array.from(secret));
});

test("picture changes at most the lowest bit of each colour value", () => {
  const pixels = new Uint8ClampedArray(8 * 8 * 4).fill(200);
  const stego = hideInPixels(pixels, enc("hi"));
  for (let i = 0; i < pixels.length; i++) {
    assert.ok(Math.abs(stego[i] - pixels[i]) <= 1);
    if (i % 4 === 3) assert.equal(stego[i], pixels[i]);
  }
});

test("picture refuses a secret that is too big", () => {
  const pixels = new Uint8ClampedArray(4 * 4 * 4).fill(0);
  assert.equal(imageCapacityBytes(4, 4), 2);
  assert.throws(() => hideInPixels(pixels, enc("this is far too long")));
});

test("a plain picture reads as no message", () => {
  const pixels = new Uint8ClampedArray(64 * 64 * 4).fill(128);
  assert.equal(revealFromPixels(pixels), null);
});

test("every find drill item decodes to what it hides", () => {
  for (let run = 0; run < 25; run++) {
    const drill = buildFindDrill(8);
    assert.equal(drill.length, 8);
    for (const answer of drill) {
      const found = revealAnyText(answer.item.text);
      if (answer.item.hidden) {
        assert.equal(found?.secret, answer.secret);
        assert.equal(found?.method, answer.method);
      } else {
        assert.equal(found, null);
      }
    }
  }
});
