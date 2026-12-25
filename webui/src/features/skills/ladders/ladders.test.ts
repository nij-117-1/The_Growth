import assert from "node:assert/strict";
import { test } from "node:test";
import { AREAS } from "../../activity-log/types";
import { ALL_LADDERS } from "./index";

test("every ladder is well formed", () => {
  assert.equal(new Set(ALL_LADDERS.map((l) => l.id)).size, ALL_LADDERS.length, "duplicate ladder id");
  for (const ladder of ALL_LADDERS) {
    assert.match(ladder.id, /^[a-z0-9-]{1,60}$/);
    assert.ok(AREAS.includes(ladder.area), ladder.id);
    assert.ok(ladder.steps.length >= 3, `${ladder.id} needs at least 3 steps`);
    assert.equal(new Set(ladder.steps.map((s) => s.id)).size, ladder.steps.length, `${ladder.id}: duplicate step id`);
    for (const step of ladder.steps) {
      assert.match(step.id, /^[a-z0-9-]{1,60}$/, `${ladder.id}/${step.id}`);
      assert.ok(step.title && step.canDo && step.how.length && step.doneWhen, `${ladder.id}/${step.id} is incomplete`);
    }
    for (const link of [...(ladder.tools ?? []), ...ladder.steps.flatMap((s) => (s.link ? [s.link] : []))]) assert.match(link.href, /^\//, `${ladder.id}: links are in-app paths`);
  }
});
