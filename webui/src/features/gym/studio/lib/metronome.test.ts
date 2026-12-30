/** Run from webui/: node /tmp/opencode/run-test.cjs src/features/gym/studio/lib/metronome.test.ts */
import { test } from "node:test";
import assert from "node:assert/strict";
import { beatSeconds, clampBpm, clickFor, MAX_BPM, MIN_BPM, tempoName } from "./metronome";

/** Which bar numbers (1-based) are silent for each "Silent bars" setting, over 8 bars of 4 beats. */
function silentBars(silentEvery: number, beatsPerBar = 4, bars = 8): number[] {
  const found: number[] = [];
  for (let bar = 1; bar <= bars; bar += 1) {
    const beat = (bar - 1) * beatsPerBar;
    if (clickFor(beat, beatsPerBar, silentEvery).silent) found.push(bar);
  }
  return found;
}

test("the first beat of every bar is accented, the others are not", () => {
  const cases: [beat: number, beatsPerBar: number, accent: boolean][] = [
    [0, 4, true],
    [1, 4, false],
    [3, 4, false],
    [4, 4, true],
    [8, 4, true],
    [9, 4, false],
    [0, 2, true],
    [1, 2, false],
    [2, 2, true],
    [5, 6, false],
    [6, 6, true],
  ];
  for (const [beat, beatsPerBar, accent] of cases) {
    assert.equal(clickFor(beat, beatsPerBar, 0).accent, accent, `beat ${beat} in ${beatsPerBar}/bar`);
  }
});

test("with silent bars set to Never, no bar is silent", () => {
  assert.deepEqual(silentBars(0), []);
  assert.deepEqual(silentBars(0, 3), []);
});

test("silent bars follow the setting: every 4th bar and every 2nd bar", () => {
  assert.deepEqual(silentBars(4), [4, 8], "every 4th bar");
  assert.deepEqual(silentBars(2), [2, 4, 6, 8], "every 2nd bar");
});

test("silent bars work for each beats-per-bar choice", () => {
  const cases: [beatsPerBar: number, silentEvery: number, bars: number[]][] = [
    [2, 2, [2, 4, 6, 8]],
    [3, 4, [4, 8]],
    [6, 4, [4, 8]],
    [4, 4, [4, 8]],
  ];
  for (const [beatsPerBar, silentEvery, bars] of cases) {
    assert.deepEqual(silentBars(silentEvery, beatsPerBar), bars, `${beatsPerBar}/bar, every ${silentEvery}`);
  }
});

test("a silent beat is still accented or not as usual, so only the sound is dropped", () => {
  const beat = 3 * 4; // first beat of bar 4, which is silent when every 4th bar is silent
  assert.deepEqual(clickFor(beat, 4, 4), { accent: true, silent: true });
  assert.deepEqual(clickFor(beat + 1, 4, 4), { accent: false, silent: true });
});

test("beat length in seconds from the tempo", () => {
  const cases: [bpm: number, seconds: number][] = [
    [60, 1],
    [120, 0.5],
    [40, 1.5],
    [80, 0.75],
  ];
  for (const [bpm, seconds] of cases) {
    assert.equal(beatSeconds(bpm), seconds, `${bpm} bpm`);
  }
});

test("speeds are kept inside the slider range and made whole", () => {
  assert.equal(clampBpm(10), MIN_BPM);
  assert.equal(clampBpm(400), MAX_BPM);
  assert.equal(clampBpm(80.4), 80);
  assert.equal(clampBpm(79.5), 80);
  assert.equal(clampBpm(Number.NaN), MIN_BPM);
  assert.equal(clampBpm(120), 120);
});

test("the tempo marking changes at the usual boundaries", () => {
  const cases: [bpm: number, name: string][] = [
    [40, "Largo"],
    [59, "Largo"],
    [60, "Adagio"],
    [75, "Adagio"],
    [76, "Andante"],
    [107, "Andante"],
    [108, "Moderato"],
    [119, "Moderato"],
    [120, "Allegro"],
    [155, "Allegro"],
    [156, "Presto"],
    [208, "Presto"],
  ];
  for (const [bpm, name] of cases) {
    assert.equal(tempoName(bpm).name, name, `${bpm} bpm`);
  }
  assert.equal(tempoName(80).gloss, "walking pace");
});
