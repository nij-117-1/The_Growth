import { test } from "node:test";
import assert from "node:assert/strict";
import { FRAME_MS, MAX_SEGMENT_MS, SpeechSegmenter, frameRms } from "./segmenter";

const SAMPLES = 320; // 20 ms at 16 kHz
const loud = () => new Float32Array(SAMPLES).fill(0.5);
const silent = () => new Float32Array(SAMPLES);
const frames = (n: number, make: () => Float32Array) => Array.from({ length: n }, make);

function feed(segmenter: SpeechSegmenter, list: Float32Array[]) {
  const out: Float32Array[] = [];
  for (const frame of list) out.push(...segmenter.push(frame));
  return out;
}

test("empty state: silence alone never opens a segment", () => {
  const segmenter = new SpeechSegmenter();
  assert.deepEqual(feed(segmenter, frames(200, silent)), []);
  assert.deepEqual(segmenter.flush(), []);
});

test("happy path: a sentence followed by a pause is cut into one segment", () => {
  const segmenter = new SpeechSegmenter();
  // 20 quiet frames, 25 loud frames (500 ms), then 35 silent frames (700 ms) closes the segment.
  const out = feed(segmenter, [...frames(20, silent), ...frames(25, loud), ...frames(35, silent)]);
  assert.equal(out.length, 1);
  // Kept: 15 pre-roll frames (300 ms), the 24 more loud frames, and a 10-frame (200 ms) tail.
  assert.equal(out[0].length, (15 + 24 + 10) * SAMPLES);
});

test("boundary: the pause must reach 700 ms before the segment closes", () => {
  const segmenter = new SpeechSegmenter();
  const out = feed(segmenter, [...frames(25, loud), ...frames(34, silent)]);
  assert.deepEqual(out, []);
  assert.equal(segmenter.flush().length, 1);
});

test("boundary: 400 ms of speech is kept, 380 ms is dropped as room noise", () => {
  const kept = new SpeechSegmenter();
  assert.equal(feed(kept, [...frames(20, loud), ...frames(35, silent)]).length, 1);

  const dropped = new SpeechSegmenter();
  assert.deepEqual(feed(dropped, [...frames(19, loud), ...frames(35, silent)]), []);
});

test("boundary: a frame exactly at the speech threshold counts as speech", () => {
  const threshold = (value: number) => new Float32Array(SAMPLES).fill(value);
  const atThreshold = new SpeechSegmenter();
  assert.equal(feed(atThreshold, [...frames(20, () => threshold(0.012)), ...frames(35, silent)]).length, 1);

  const belowThreshold = new SpeechSegmenter();
  assert.deepEqual(feed(belowThreshold, [...frames(40, () => threshold(0.0119)), ...frames(35, silent)]), []);
});

test("max length: a continuous voice is cut at 15 seconds, not held open", () => {
  const segmenter = new SpeechSegmenter();
  const maxFrames = MAX_SEGMENT_MS / FRAME_MS; // 750
  const before = feed(segmenter, frames(maxFrames - 1, loud));
  assert.deepEqual(before, []);
  const cut = segmenter.push(loud());
  assert.equal(cut.length, 1);
  assert.equal(cut[0].length, maxFrames * SAMPLES);
});

test("flush: an open segment is returned when recording stops mid-sentence", () => {
  const segmenter = new SpeechSegmenter();
  feed(segmenter, frames(30, loud));
  const out = segmenter.flush();
  assert.equal(out.length, 1);
  assert.equal(segmenter.flush().length, 0, "nothing is left after the flush");
});

test("flush with a too-short open segment drops it", () => {
  const segmenter = new SpeechSegmenter();
  feed(segmenter, frames(5, loud));
  assert.deepEqual(segmenter.flush(), []);
});

test("two sentences with a long pause between them give two segments", () => {
  const segmenter = new SpeechSegmenter();
  const out = feed(segmenter, [
    ...frames(25, loud),
    ...frames(40, silent),
    ...frames(25, loud),
    ...frames(40, silent),
  ]);
  assert.equal(out.length, 2);
});

test("frameRms: silence, a constant level, and an empty frame", () => {
  const cases: Array<[string, Float32Array, number]> = [
    ["silence", new Float32Array(SAMPLES), 0],
    ["constant 0.5", new Float32Array(SAMPLES).fill(0.5), 0.5],
    ["empty frame", new Float32Array(0), 0],
  ];
  for (const [label, frame, expected] of cases) {
    assert.ok(Math.abs(frameRms(frame) - expected) < 1e-9, label);
  }
});
