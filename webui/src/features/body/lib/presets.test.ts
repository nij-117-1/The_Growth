import assert from "node:assert/strict";
import { test } from "node:test";
import { PRESETS } from "./presets";

test("every preset id is unique and has at least one move and positive timings", () => {
  const ids = PRESETS.map((preset) => preset.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const preset of PRESETS) {
    assert.ok(preset.moves.length > 0, `${preset.id} has no moves`);
    assert.ok(preset.config.rounds > 0, `${preset.id} has no rounds`);
    assert.ok(preset.config.workSec > 0 && preset.config.restSec >= 0, `${preset.id} has bad timings`);
  }
});

test("the links from Body Basics resolve to a preset", () => {
  // nextAction() links to these ids; a missing one would open an empty timer.
  for (const id of ["mobility-5", "mobility-10", "strength"]) {
    assert.ok(PRESETS.some((preset) => preset.id === id), `missing preset ${id}`);
  }
});

test("stretch routines have one hold per round, so no move is skipped", () => {
  for (const preset of PRESETS.filter((item) => item.id.startsWith("mobility-"))) {
    assert.equal(preset.config.rounds, preset.moves.length, preset.id);
  }
});
