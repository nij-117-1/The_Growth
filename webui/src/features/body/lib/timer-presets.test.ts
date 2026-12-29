import assert from "node:assert/strict";
import { test } from "node:test";
import { PRESETS } from "./presets";
import { createTimer, sanitizeConfig, segments, startTimer, viewTimer } from "../../practice/practice-log/lib/timer";

test("exercise timers: every preset config is already within the timer's limits", () => {
  for (const preset of PRESETS) {
    assert.deepEqual(sanitizeConfig(preset.config), preset.config, preset.id);
  }
});

test("exercise timers: each round count is a whole number of passes through the moves", () => {
  for (const preset of PRESETS) {
    assert.equal(preset.config.rounds % preset.moves.length, 0, preset.id);
  }
});

test("exercise timers: work rounds run in order and the move repeats as the list runs out", () => {
  for (const preset of PRESETS) {
    const t0 = 1_000_000;
    const timer = startTimer(createTimer(preset.config), t0);
    let elapsed = 0;
    const shown: string[] = [];
    for (const segment of segments(preset.config)) {
      if (segment.phase === "work") {
        const view = viewTimer(timer, t0 + elapsed);
        assert.equal(view.phase, "work", `${preset.id} round ${segment.round}`);
        assert.equal(view.round, segment.round, `${preset.id} round number`);
        shown.push(preset.moves[(view.round - 1) % preset.moves.length]);
      }
      elapsed += segment.durationMs;
    }
    assert.equal(shown.length, preset.config.rounds, preset.id);
    shown.forEach((move, index) => assert.equal(move, preset.moves[index % preset.moves.length], `${preset.id} round ${index + 1}`));
  }
});

test("exercise timers: the last segment is always work, so no rest follows the final round", () => {
  for (const preset of PRESETS) {
    assert.equal(segments(preset.config).at(-1)?.phase, "work", preset.id);
  }
});
