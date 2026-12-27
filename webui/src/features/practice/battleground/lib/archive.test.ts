// src/features/practice/battleground/lib/archive.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { BattleRoundRecord, BattlegroundSession } from "../types";
import { MAX_ARCHIVE, archiveEntry, averageScorePercent } from "./archive";

function round(score: number): Pick<BattleRoundRecord, "score"> {
  return { score };
}

describe("averageScorePercent", () => {
  it("is null before any round (empty state)", () => {
    assert.equal(averageScorePercent([]), null);
  });

  it("averages the round scores as a whole percentage (happy path)", () => {
    assert.equal(averageScorePercent([round(0.5), round(0.75)]), 63);
  });

  it("returns 0 when every round scores zero (error path: a poor battle still shows a value)", () => {
    assert.equal(averageScorePercent([round(0), round(0)]), 0);
  });
});

describe("archiveEntry", () => {
  const session = {
    id: "battle-1",
    context: { domain: "Port defence", difficulty: "hard" },
    combatStyle: "Attrition",
  } as unknown as BattlegroundSession;

  it("records the battle, its round count, and the average (happy path)", () => {
    const entry = archiveEntry(session, [round(1), round(0.5)] as BattleRoundRecord[], "Mission accomplished.");
    assert.equal(entry.id, "battle-1");
    assert.equal(entry.domain, "Port defence");
    assert.equal(entry.roundsPlayed, 2);
    assert.equal(entry.averageScore, 75);
    assert.equal(entry.outcome, "Mission accomplished.");
  });

  it("has a null average and zero rounds for a battle ended before any move (empty state)", () => {
    const entry = archiveEntry(session, [], "You ended the battle early.");
    assert.equal(entry.roundsPlayed, 0);
    assert.equal(entry.averageScore, null);
  });
});

describe("archive limit and skill scope", () => {
  it("keeps the limit used by the page", () => {
    assert.equal(MAX_ARCHIVE, 50);
  });

  it("shows a finished battle only under the skill it was saved with", () => {
    const savedUnderA = { masterSubjectId: "skill-a" };
    assert.equal(inMasterSubjectScope(savedUnderA, { activeId: "skill-a", legacyId: "skill-a" }), true);
    assert.equal(inMasterSubjectScope(savedUnderA, { activeId: "skill-b", legacyId: "skill-a" }), false);
  });
});
