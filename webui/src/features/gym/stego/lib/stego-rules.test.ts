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
} from "./stego";

const lines = (count: number) => Array.from({ length: count }, (_, i) => `Note ${i + 1} is ready.`).join("\n");

test("zero-width refuses an empty cover", () => {
  assert.throws(() => hideZeroWidth("", "HI"), /cover text is empty/);
});

test("zero-width keeps a multi-unit first character intact", () => {
  const stego = hideZeroWidth("👍 ok", "GO");
  assert.equal(stego.replace(/[\u200B\u200C\u2060]/g, ""), "👍 ok");
  assert.equal(revealZeroWidth(stego), "GO");
});

test("zero-width rejects payloads that are not whole bytes", () => {
  const cases = [
    { name: "one bit", text: "a\u2060\u200B\u2060" },
    { name: "six bits", text: "a\u2060\u200B\u200B\u200B\u200B\u200B\u200B\u2060" },
  ];
  for (const { name, text } of cases) assert.equal(revealZeroWidth(text), null, name);
});

test("zero-width does not treat an empty marker pair as a secret", () => {
  assert.equal(revealZeroWidth("Plain a\u2060\u2060 text"), null);
  assert.equal(revealAnyText("Plain a\u2060\u2060 text"), null);
});

test("whitespace refuses a secret longer than 255 bytes", () => {
  assert.throws(() => hideWhitespace(lines(1100), "x".repeat(256)), /too long/);
});

test("whitespace needs 4 lines plus 4 per byte, and no fewer", () => {
  const cases = [
    { secret: "", lines: 4 },
    { secret: "A", lines: 8 },
    { secret: "GO", lines: 12 },
  ];
  for (const { secret, lines: needed } of cases) {
    assert.doesNotThrow(() => hideWhitespace(lines(needed), secret), `secret "${secret}" at ${needed} lines`);
    assert.throws(() => hideWhitespace(lines(needed - 1), secret), /needs \d+ lines/, `secret "${secret}" at ${needed - 1} lines`);
  }
});

test("whitespace round-trips a multi-byte secret", () => {
  const secret = "café ✓";
  // "café ✓" is 9 UTF-8 bytes: 8 + 72 bits = 40 lines.
  assert.equal(revealWhitespace(hideWhitespace(lines(40), secret)), secret);
});

test("whitespace does not read four stray trailing spaces as a secret", () => {
  assert.equal(revealWhitespace("one \ntwo \nthree \nfour \nfive"), null);
});

test("picture capacity is the number of bytes after the 32-bit length", () => {
  const cases = [
    { w: 1, h: 1, bytes: 0 },
    { w: 2, h: 2, bytes: 0 },
    { w: 4, h: 4, bytes: 2 },
    { w: 256, h: 256, bytes: 24572 },
  ];
  for (const { w, h, bytes } of cases) assert.equal(imageCapacityBytes(w, h), bytes, `${w}x${h}`);
});

test("picture reader returns null for images too small to hold a length", () => {
  const cases = [
    { w: 1, h: 1 },
    { w: 2, h: 2 },
  ];
  for (const { w, h } of cases) {
    assert.equal(revealFromPixels(new Uint8ClampedArray(w * h * 4).fill(255)), null, `${w}x${h}`);
  }
});

test("picture round-trips a short ASCII secret through a 16x16 cover", () => {
  const pixels = new Uint8ClampedArray(16 * 16 * 4).fill(0);
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
  const stego = hideInPixels(pixels, new TextEncoder().encode("ok"));
  assert.deepEqual(Array.from(revealFromPixels(stego) ?? []), [111, 107]);
});

test("find drill has the requested size with sequential ids", () => {
  for (const count of [1, 2, 3, 8]) {
    const drill = buildFindDrill(count);
    assert.equal(drill.length, count, `count ${count}`);
    assert.deepEqual(drill.map((a) => a.item.id), Array.from({ length: count }, (_, i) => i), `count ${count}`);
  }
});

test("find drill of 8 has exactly 4 hidden items, each with its method and secret", () => {
  for (let run = 0; run < 25; run++) {
    const drill = buildFindDrill(8);
    const hidden = drill.filter((a) => a.item.hidden);
    assert.equal(hidden.length, 4);
    for (const answer of hidden) {
      assert.ok(answer.method === "zero-width" || answer.method === "whitespace");
      assert.ok(answer.secret && answer.secret.length > 0);
    }
    for (const answer of drill.filter((a) => !a.item.hidden)) {
      assert.equal(answer.secret, undefined);
    }
  }
});
