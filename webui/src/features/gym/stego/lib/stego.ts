// src/features/gym/stego/lib/stego.ts
/**
 * Steganography helpers: hide a short secret inside ordinary text or a picture, and find it again.
 * Pure and client-safe. Nothing here is secure encryption. It only hides that a message exists.
 */

export const TEXT_METHODS = ["zero-width", "whitespace"] as const;
export type TextMethod = (typeof TEXT_METHODS)[number];

export const METHOD_NAMES: Record<TextMethod, string> = {
  "zero-width": "Zero-width characters",
  whitespace: "Trailing spaces and tabs",
};

const ZERO = "\u200B"; // zero-width space: a 0 bit
const ONE = "\u200C"; // zero-width non-joiner: a 1 bit
const MARK = "\u2060"; // word joiner: brackets the hidden bits

const encoder = new TextEncoder();

export function bytesToBits(bytes: Uint8Array): number[] {
  const bits: number[] = [];
  for (const byte of bytes) for (let i = 7; i >= 0; i--) bits.push((byte >> i) & 1);
  return bits;
}

export function bitsToBytes(bits: number[]): Uint8Array {
  const out = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < out.length; i++) {
    let value = 0;
    for (let j = 0; j < 8; j++) value = (value << 1) | (bits[i * 8 + j] ?? 0);
    out[i] = value;
  }
  return out;
}

function decodeUtf8(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

// ---------- Zero-width method ----------

/** Puts the secret, as invisible characters, after the first character of the cover text. */
export function hideZeroWidth(cover: string, secret: string): string {
  const chars = Array.from(cover);
  if (chars.length === 0) throw new Error("The cover text is empty.");
  if (cover.includes(MARK)) throw new Error("The cover text contains a character used for hiding.");
  const bits = bytesToBits(encoder.encode(secret));
  const payload = MARK + bits.map((bit) => (bit ? ONE : ZERO)).join("") + MARK;
  return chars[0] + payload + chars.slice(1).join("");
}

/** Finds and decodes a zero-width payload. Returns null when there is none. */
export function revealZeroWidth(text: string): string | null {
  const match = new RegExp(`${MARK}([${ZERO}${ONE}]*)${MARK}`).exec(text);
  if (!match) return null;
  const hidden = match[1];
  if (hidden.length === 0 || hidden.length % 8 !== 0) return null;
  const bits = Array.from(hidden, (char) => (char === ONE ? 1 : 0));
  return decodeUtf8(bitsToBytes(bits));
}

// ---------- Whitespace method ----------

/** Each line ends with 2 bits of hidden value: none of these, or one of these, as a trailing suffix. */
const SUFFIX_FOR_VALUE = [" ", "\t", "  ", " \t"] as const;
/** Longest suffixes first, so " \t" is not read as "\t". */
const MATCH_ORDER = [" \t", "  ", "\t", " "] as const;
const VALUE_OF: Record<string, number> = { " \t": 3, "  ": 2, "\t": 1, " ": 0 };

/**
 * Hides the secret in the trailing whitespace of the first lines. The first byte is the secret's
 * length, so the cover needs about 4 lines plus 4 per secret byte.
 */
export function hideWhitespace(cover: string, secret: string): string {
  const bytes = encoder.encode(secret);
  if (bytes.length > 255) throw new Error("The secret is too long for this method.");
  const bits = [...bytesToBits(Uint8Array.of(bytes.length)), ...bytesToBits(bytes)];
  if (bits.length % 2) bits.push(0);
  const lines = cover.split("\n").map((line) => line.replace(/[ \t]+$/, ""));
  const needed = bits.length / 2;
  if (needed > lines.length) throw new Error(`The cover needs ${needed} lines. It has ${lines.length}.`);
  for (let i = 0; i < needed; i++) {
    lines[i] += SUFFIX_FOR_VALUE[bits[2 * i] * 2 + bits[2 * i + 1]];
  }
  return lines.join("\n");
}

/** Lines of cover the whitespace method needs: a length byte plus the secret, 2 bits per line. */
export function whitespaceLinesNeeded(secret: string): number {
  return 4 + 4 * encoder.encode(secret).length;
}

/** Adds numbered filler lines until the cover has at least this many. The existing text is kept. */
export function padLines(cover: string, needed: number): string {
  const lines = cover ? cover.split("\n") : [];
  while (lines.length < needed) lines.push(`Reminder ${lines.length + 1}: check your bay before the shift ends.`);
  return lines.join("\n");
}

/** Reads the whitespace payload from the first run of lines. Returns null when nothing valid is there. */
export function revealWhitespace(text: string): string | null {
  const bits: number[] = [];
  for (const line of text.split("\n")) {
    const suffix = MATCH_ORDER.find((candidate) => line.endsWith(candidate));
    if (suffix === undefined) break;
    const value = VALUE_OF[suffix];
    bits.push(value >> 1, value & 1);
  }
  if (bits.length < 8) return null;
  const length = bitsToBytes(bits.slice(0, 8))[0];
  if (length === 0 || bits.length < 8 + length * 8) return null;
  return decodeUtf8(bitsToBytes(bits.slice(8, 8 + length * 8)));
}

/** Tries each text method. Returns the method and the secret, or null when neither finds one. */
export function revealAnyText(text: string): { method: TextMethod; secret: string } | null {
  const zero = revealZeroWidth(text);
  if (zero !== null) return { method: "zero-width", secret: zero };
  const spaces = revealWhitespace(text);
  if (spaces !== null) return { method: "whitespace", secret: spaces };
  return null;
}

/** Shows invisible characters as visible marks, so a learner can see where they are. */
export function visualiseHidden(text: string): string {
  return text
    .split("\n")
    .map((line) =>
      line
        .replace(/[ \t]+$/, (trailing) => trailing.replace(/ /g, "·").replace(/\t/g, "→"))
        .replace(/\u200B/g, "[0]")
        .replace(/\u200C/g, "[1]")
        .replace(/\u2060/g, "|")
        .replace(/\u200D/g, "[join]"),
    )
    .join("\n");
}

// ---------- Picture method (least significant bit) ----------

/** The first 32 bits store the secret's length. Each pixel gives 3 bits: red, green and blue. */
const LENGTH_BITS = 32;

/** The slot (index into RGBA data) that holds the k-th bit. Alpha is never changed. */
const slot = (k: number) => Math.floor(k / 3) * 4 + (k % 3);

export function imageCapacityBytes(width: number, height: number): number {
  return Math.max(0, Math.floor((width * height * 3 - LENGTH_BITS) / 8));
}

/** Writes the secret into the lowest bit of each red, green and blue value. Returns a new array. */
export function hideInPixels(rgba: Uint8ClampedArray, secret: Uint8Array): Uint8ClampedArray {
  const capacity = Math.floor(rgba.length / 4) * 3;
  const bits = [...bytesToBits(Uint8Array.of((secret.length >>> 24) & 255, (secret.length >>> 16) & 255, (secret.length >>> 8) & 255, secret.length & 255)), ...bytesToBits(secret)];
  if (bits.length > capacity) throw new Error("The picture is too small for this secret.");
  const out = new Uint8ClampedArray(rgba);
  bits.forEach((bit, k) => {
    out[slot(k)] = (out[slot(k)] & 0xfe) | bit;
  });
  return out;
}

/** Reads a secret written by hideInPixels. Returns null when the length does not fit the picture. */
export function revealFromPixels(rgba: Uint8ClampedArray): Uint8Array | null {
  const capacity = Math.floor(rgba.length / 4) * 3;
  if (capacity < LENGTH_BITS) return null;
  let length = 0;
  for (let k = 0; k < LENGTH_BITS; k++) length = length * 2 + (rgba[slot(k)] & 1);
  if (length === 0 || LENGTH_BITS + length * 8 > capacity) return null;
  const bits: number[] = [];
  for (let k = LENGTH_BITS; k < LENGTH_BITS + length * 8; k++) bits.push(rgba[slot(k)] & 1);
  return bitsToBytes(bits);
}

export { decodeUtf8 };

export interface Glyph {
  /** The visible character, or the short label of an invisible one. */
  text: string;
  /** True for characters a reader would not see. */
  invisible: boolean;
}

const INVISIBLE_LABELS: Record<string, string> = {
  [ZERO]: "0",
  [ONE]: "1",
  [MARK]: "mark",
  "\u200D": "join",
  "\uFEFF": "bom",
};

/** Splits one line into runs of visible text and single invisible characters. */
export function inspectLine(line: string): Glyph[] {
  return line
    .split(/([\u200B\u200C\u200D\u2060\uFEFF])/)
    .filter(Boolean)
    .map((part) => (INVISIBLE_LABELS[part] ? { text: INVISIBLE_LABELS[part], invisible: true } : { text: part, invisible: false }));
}

/** Splits a line into its words and the spaces and tabs left at its end. */
export function splitTrailing(line: string): { body: string; trailing: string } {
  const body = line.replace(/[ \t]+$/, "");
  return { body, trailing: line.slice(body.length) };
}

/** Counts what an inspector can measure: invisible characters and lines that end in spaces or tabs. */
export function clueCounts(text: string): { invisible: number; paddedLines: number; lines: number } {
  const lines = text.split("\n");
  return {
    invisible: (text.match(/[\u200B\u200C\u200D\u2060\uFEFF]/g) ?? []).length,
    paddedLines: lines.filter((line) => /[ \t]$/.test(line)).length,
    lines: lines.length,
  };
}
