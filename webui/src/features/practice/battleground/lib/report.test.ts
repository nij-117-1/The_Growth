// src/features/practice/battleground/lib/report.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { BattlegroundSession } from "../types";
import { asBullets, battleReport, briefingMarkdown, debriefMarkdown, label } from "./report";

function session(overrides: Partial<BattlegroundSession> = {}): BattlegroundSession {
  return {
    id: "battle-1",
    context: {
      domain: "port defence",
      difficulty: "hard",
      scenario_context: "A harbour under drone attack.",
      terrain: "Fog over the outer breakwater.",
      user_profile: "Callsign Ash, a logistics officer.",
      opponent_profile: "A rival fleet with a taste for feints.",
    },
    expertise: "logistics",
    combatStyle: "defensive",
    missionObjective: "Keep the port open for 48 hours.",
    rulesOfEngagement: ["No strikes on civilian piers", "Report every contact"],
    opponentStrategy: "Probe, then flank.",
    opponentFirstImpression: "Cautious.",
    userHealth: 80,
    opponentHealth: 90,
    opponentLearningLog: "",
    roundNumber: 1,
    currentChallenge: null,
    rounds: [],
    lastEvaluation: null,
    lastMove: "",
    isActive: true,
    terminationReason: "",
    draft: "",
    ...overrides,
  };
}

describe("label", () => {
  it("turns underscores into spaces so tactic names read as words", () => {
    assert.equal(label("flanking_maneuver"), "flanking maneuver");
    assert.equal(label("full_assault"), "full assault");
  });

  it("leaves a name with no underscores unchanged (boundary)", () => {
    assert.equal(label("ambush"), "ambush");
    assert.equal(label(""), "");
  });
});

describe("asBullets", () => {
  it("prefixes plain lines with a dash so Markdown keeps them as separate items", () => {
    assert.equal(asBullets("first\nsecond"), "- first\n- second");
  });

  it("keeps lines that already start with a bullet or a number", () => {
    const input = ["- dash item", "* star item", "+ plus item", "1. numbered", "2) bracketed"].join("\n");
    assert.equal(asBullets(input), input);
  });

  it("drops blank lines and trims spaces (empty and boundary input)", () => {
    assert.equal(asBullets("  alpha  \n\n   \n beta"), "- alpha\n- beta");
    assert.equal(asBullets(""), "");
  });
});

describe("briefingMarkdown", () => {
  it("writes each non-empty section under its own heading (happy path)", () => {
    const md = briefingMarkdown(session());
    assert.match(md, /#### Situation\n\nA harbour under drone attack\./);
    assert.match(md, /#### Terrain and conditions\n\nFog over the outer breakwater\./);
    assert.match(md, /#### Rules of engagement\n\n- No strikes on civilian piers\n- Report every contact/);
    assert.match(md, /#### You\n\nCallsign Ash/);
    assert.match(md, /#### Your opponent\n\nA rival fleet/);
  });

  it("omits a section whose text is blank (empty state)", () => {
    const base = session();
    const md = briefingMarkdown(
      session({ context: { ...base.context, terrain: "   " }, rulesOfEngagement: [] }),
    );
    assert.doesNotMatch(md, /Terrain and conditions/);
    assert.doesNotMatch(md, /Rules of engagement/);
    assert.match(md, /#### Situation/);
  });
});

describe("debriefMarkdown", () => {
  const full = {
    summary: "You held the pier under pressure.",
    strengths: ["Round 2: you pulled reserves early.", "Round 4: clear reporting"],
    mistakes: ["Round 3: the\nflank went unchecked."],
    opponent_read: "Predictable after a delay.",
    drills: [{ title: "Flank checks", how: "Scan both ends each round." }],
  };

  it("builds ## sections and ### drill cards (happy path)", () => {
    const md = debriefMarkdown(full);
    assert.match(md, /^## Verdict\n\nYou held the pier under pressure\./);
    assert.match(md, /## What worked\n\n- Round 2: you pulled reserves early\.\n- Round 4: clear reporting/);
    assert.match(md, /## Practise next\n\n### Flank checks\n\nScan both ends each round\./);
  });

  it("joins a line-broken mistake into a single list item", () => {
    assert.match(debriefMarkdown(full), /- Round 3: the flank went unchecked\./);
  });

  it("omits sections that are empty (empty state)", () => {
    const md = debriefMarkdown({ ...full, strengths: [], drills: [], opponent_read: " " });
    assert.doesNotMatch(md, /What worked/);
    assert.doesNotMatch(md, /Practise next/);
    assert.doesNotMatch(md, /How the opponent read you/);
    assert.match(md, /What cost you/);
  });
});

describe("battleReport", () => {
  it("shows an em dash average and In progress before any round (empty state)", () => {
    const md = battleReport(session());
    assert.match(md, /^# Battleground report/);
    assert.match(md, /\*\*Average score:\*\* —/);
    assert.match(md, /\*\*Result:\*\* In progress/);
    assert.match(md, /## Rounds$/);
    assert.doesNotMatch(md, /### Round/);
  });

  it("lists each round with its tactic, score and move, and the average (happy path)", () => {
    const md = battleReport(
      session({
        terminationReason: "Mission accomplished.",
        rounds: [
          { round: 1, tactic: "flanking_maneuver", move: "Hold the east gate.", score: 0.5, feedback: "Good start." },
          { round: 2, tactic: "ambush", move: "Divert the convoy.", score: 0.8 },
        ],
      }),
    );
    assert.match(md, /\*\*Average score:\*\* 65%/);
    assert.match(md, /\*\*Result:\*\* Mission accomplished\./);
    assert.match(md, /### Round 1: flanking maneuver \(50%\)\n\n\*\*Your move:\*\* Hold the east gate\.\n\n\*\*Feedback:\*\* Good start\./);
    assert.match(md, /### Round 2: ambush \(80%\)\n\n\*\*Your move:\*\* Divert the convoy\.$/);
  });

  it("appends the after-action review only when one exists", () => {
    assert.doesNotMatch(battleReport(session()), /After-action review/);
    const md = battleReport(session({ debrief: "## Verdict\n\nSteady." }));
    assert.match(md, /# After-action review\n\n## Verdict\n\nSteady\.$/);
  });
});
